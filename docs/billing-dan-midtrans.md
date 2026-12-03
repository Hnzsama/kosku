# Modul Billing & Integrasi Midtrans

**Dokumen Induk:** [PRD.md](file:///home/Akuma/projects/kosku/docs/PRD.md)  
**Aktor Terkait:** `owner`, `staff`, `tenant`, Midtrans Webhook  
**Tabel Terkait:** `leases`, `invoices`, `payments`, `settings`

---

## 1. Siklus Tagihan (`invoices`)

### 1.1 Tipe & Status Tagihan
- **Tipe (`invoices.type`):**
  - `booking_dp`: Uang muka pemesanan kamar.
  - `monthly_rent`: Tagihan sewa bulanan reguler.
  - `prorate_rent`: Tagihan sewa proporsional saat check-in di tengah periode.
  - `deposit`: Tagihan uang jaminan kamar.
  - `penalty`: Tagihan denda terpisah (jika tidak digabung ke `late_fee_amount`).
  - `other`: Tagihan tambahan (misal selisih kerusakan saat check-out).
- **Status (`invoices.status`):**
  - `unpaid`: Tagihan terbit, belum ada pembayaran atau transaksi Midtrans aktif.
  - `pending_payment`: Penghuni sudah membuat transaksi Midtrans (`snap_token` aktif) dan menunggu pembayaran selesai.
  - `paid`: Tagihan lunas (`paid_amount >= total_amount`).
  - `overdue`: Melewati `due_date` dan belum lunas.
  - `cancelled`: Tagihan dibatalkan (misal karena booking batal atau check-out sebelum periode dimulai).

### 1.2 Generate Tagihan Bulanan & Prorata
- **Format Nomor Invoice:** `INV-YYYYMM-XXXX` (unik, misal `INV-202612-0042`).
- **Tagihan Bulanan Otomatis:**
  - Dijalankan oleh Laravel Scheduler setiap hari pukul `00:05` WIB (`billing:generate-monthly-invoices`).
  - Memeriksa semua kontrak `leases` dengan `status = 'active'` di mana `H - 7` sebelum `due_day` bulan berjalan atau bulan berikutnya sudah masuk, dan belum memiliki invoice untuk `period_month` (`YYYY-MM`) tersebut.
  - Menggunakan *unique constraint* atau pengecekan `(lease_id, type, period_month)` agar tidak pernah terjadi duplikasi tagihan untuk bulan yang sama.
- **Perhitungan Prorata (`prorate_rent`):**
  - Digunakan jika `prorate_first_month = true` saat check-in.
  - Rumus:
    $$\text{amount} = \text{round\_to\_1000}\left(\frac{\text{jumlah\_hari\_terpakai}}{\text{jumlah\_hari\_dalam\_bulan}} \times \text{monthly\_rent}\right)$$
  - `jumlah_hari_terpakai` dihitung dari `check_in_date` sampai satu hari sebelum `due_day` berikutnya. Pembulatan ke ribuan terdekat (atau sesuai konfigurasi `settings`).

### 1.3 Denda Keterlambatan (Opsional)
Dikonfigurasi di `settings` (`group = 'billing'`) oleh `owner`:
- `late_fee_enabled` (`true` / `false`)
- `late_fee_type` (`fixed_per_day` | `fixed_once` | `percentage_once`)
- `late_fee_amount` (misal `10000` per hari atau `50000` sekali)
- `late_fee_grace_days` (masa tenggang setelah `due_date`, misal `3` hari)
- **Eksekusi:** Scheduler harian (`billing:apply-late-fees`) mengecek invoice `unpaid`/`pending_payment`/`overdue` yang melewati `due_date + grace_days`, mengubah status menjadi `overdue`, dan memperbarui `late_fee_amount` serta `total_amount = amount + late_fee_amount`.

---

## 2. Pembayaran Manual / Tunai oleh Staff

1. Penghuni membayar tunai atau transfer langsung ke rekening Owner di luar Midtrans.
2. Staff/Owner membuka detail invoice di Admin Panel, klik **Catat Pembayaran Manual**.
3. Staff memilih `method` (`cash` atau `bank_transfer`), menginput `amount` dan `notes` (misal nomor referensi mutasi bank).
4. Sistem memproses dalam `DB::transaction()` dengan `lockForUpdate()` pada row `invoices`:
   - Membuat record `payments` dengan `status = 'settlement'`, `recorded_by = auth()->id()`, `paid_at = now()`.
   - Menambahkan `paid_amount` pada `invoices`. Jika `paid_amount >= total_amount`, status invoice menjadi `'paid'` dan `paid_at = now()`.
   - Jika terdapat record `payments` Midtrans yang masih berstatus `pending` pada invoice yang sama, sistem mengubah status payment Midtrans tersebut menjadi `'cancelled'` dan (opsional) memanggil Midtrans Cancel API agar QRIS/VA lama tidak bisa dibayar lagi.
   - Memicu pengiriman notifikasi konfirmasi pembayaran lunas (`payment_success`).

---

## 3. Alur Lengkap Pembayaran Midtrans (Snap)

### 3.1 Sequence Diagram Midtrans & Webhook

```mermaid
sequenceDiagram
    autonumber
    actor Tenant as Penghuni (Browser/React)
    participant App as Laravel Backend
    participant DB as Database (MySQL/PG)
    participant Midtrans as Midtrans Snap API

    Tenant->>App: Klik "Bayar Sekarang" (POST /tenant/invoices/{id}/pay)
    App->>DB: Lock invoice (FOR UPDATE) & cek status != paid/cancelled
    alt Sudah ada payment pending & belum expired
        App-->>Tenant: Kembalikan snap_token yang sudah ada
    else Belum ada / sudah expired
        App->>App: Buat order_id unik (KOS-{invoice_id}-{timestamp})
        App->>Midtrans: POST /snap/v1/transactions (order_id, gross_amount)
        Midtrans-->>App: Return snap_token & redirect_url
        App->>DB: Simpan payments (status: pending) & update invoice (pending_payment)
        App-->>Tenant: Kembalikan snap_token
    end

    Tenant->>Midtrans: Tampilkan Snap Popup (pilih VA / QRIS / E-Wallet) & Bayar
    Midtrans-->>Tenant: Callback onSuccess / onPending (hanya UI feedback)

    Midtrans->>App: POST /api/webhooks/midtrans (Server-to-Server Notification)
    App->>App: Verifikasi signature_key = SHA512(order_id + status_code + gross_amount + server_key)
    alt Signature tidak valid
        App-->>Midtrans: HTTP 403 Forbidden
    else Signature valid
        App->>DB: DB Transaction + Lock payment by order_id
        App->>App: Cek idempotency (apakah status payment sudah final?)
        alt transaction_status = settlement / capture (accept)
            App->>DB: Update payment -> settlement, invoice -> paid
            App->>App: Dispatch Job notifikasi payment_success
        else transaction_status = expire / cancel / deny
            App->>DB: Update payment -> expired/cancelled, kembalikan invoice -> unpaid/overdue
        end
        App-->>Midtrans: HTTP 200 OK
    end
```

### 3.2 Verifikasi Keamanan Webhook
Endpoint `POST /api/webhooks/midtrans` dikecualikan dari CSRF (`VerifyCsrfToken`) dan autentikasi sesi, namun **wajib** memvalidasi:
1. **Signature Key:**
   ```text
   expected = hash('sha512', order_id . status_code . gross_amount . config('services.midtrans.server_key'))
   ```
   Bandingkan menggunakan `hash_equals($expected, $payload['signature_key'])`. Jika gagal, tolak dengan HTTP `403`.
2. **Validasi Nominal (`gross_amount`):** Pastikan `(int) $payload['gross_amount'] === (int) $payment->amount`. Jika tidak cocok, catat log error kritis dan jangan tandai lunas.
3. **Verifikasi Fraud Status (untuk kartu kredit):** Jika `transaction_status === 'capture'`, pastikan `fraud_status === 'accept'`.

### 3.3 Idempotency & Edge Cases

| Skenario / Edge Case | Penanganan Sistem |
| :--- | :--- |
| **Double / Retry Webhook dari Midtrans** | Webhook dikunci dengan `lockForUpdate()` pada tabel `payments`. Jika `payment.status` sudah `settlement` dan webhook `settlement` datang lagi, sistem langsung mengembalikan `200 OK` tanpa menambah `paid_amount` lagi atau mengirim notifikasi ganda. |
| **Penghuni bayar tunai saat link/VA Midtrans masih aktif** | Saat Staff mencatat bayar tunai, invoice menjadi `paid` dan payment Midtrans `pending` ditandai `cancelled` (serta memanggil Midtrans `/v2/{order_id}/cancel` jika memungkinkan). Jika webhook `settlement` tetap masuk karena VA terlanjur dibayar di detik yang sama, sistem mendeteksi `invoice.status === 'paid'`, mencatat pembayaran masuk ke `payments` dengan catatan **"OVERPAYMENT / DOUBLE PAYMENT"** dan mengirim alert ke Owner untuk proses refund manual. |
| **Penghuni klik "Bayar" berkali-kali sebelum menyelesaikan Snap** | Jika ada `payment` berstatus `pending` yang dibuat < 23 jam (sebelum batas expiry Snap 24 jam) dan nominal `total_amount` invoice belum berubah (misal belum ada tambahan denda), sistem menggunakan ulang `snap_token` yang sama. Jika nominal berubah karena denda baru, payment lama dibatalkan dan dibuatkan `order_id` + `snap_token` baru. |
| **Snap Token / VA Expired** | Midtrans mengirim webhook `transaction_status = 'expire'`. Payment diubah menjadi `expired`. Invoice dikembalikan dari `pending_payment` ke `unpaid` (atau `overdue` jika sudah melewati `due_date`) agar penghuni bisa generate pembayaran baru. |
| **Callback Frontend `onSuccess` vs Webhook** | Frontend tidak pernah dipercaya untuk melunaskan invoice. Callback `onSuccess` dari Snap JS hanya menampilkan pesan *"Pembayaran sedang diverifikasi"* dan melakukan polling ringan/reload Inertia sampai webhook memproses pelunasan. |
