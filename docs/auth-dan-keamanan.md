# Modul Autentikasi, Onboarding & Keamanan Data

**Dokumen Induk:** [PRD.md](file:///home/Akuma/projects/kosku/docs/PRD.md)  
**Aktor Terkait:** `owner`, `staff`, `tenant`  
**Tabel Terkait:** `users`, `tenants`, `leases`, `tickets`, `expenses`

---

## 1. Autentikasi & Manajemen Sesi

Sistem menggunakan **Laravel Fortify** yang sudah terpasang untuk autentikasi berbasis sesi (`web` guard).

### 1.1 Aturan Registrasi & Provisioning Akun
- **Self-Registration Publik Dinonaktifkan:** Penghuni tidak mendaftar sendiri secara bebas dari halaman publik agar data kamar dan kontrak selalu terkontrol oleh pengelola.
- **Akun Owner & Staff:**
  - Akun `owner` awal dibuat melalui seeder/CLI saat instalasi awal.
  - Akun `staff` dibuat dan dikelola langsung oleh `owner` melalui menu Manajemen Staff (`users.role = 'staff'`).
- **Akun Penghuni (`tenant`):**
  - Dibuat oleh `staff`/`owner` saat proses Booking atau Check-in.
  - Sistem membuat record `users` (`role = 'tenant'`, `is_active = true`) beserta `tenants`.
  - Sistem mengirimkan **tautan aktivasi / atur password** (menggunakan `Password::broker()->sendResetLink()` atau token undangan yang dikirim via Email/WhatsApp).

### 1.2 Redirect Pasca-Login Berdasarkan Role
- `owner` & `staff` -> diarahkan ke `/admin/dashboard`
- `tenant` -> diarahkan ke `/tenant/dashboard`
- Middleware `EnsureUserHasRole` memastikan `tenant` tidak dapat mengakses route `/admin/*` (HTTP `403`), dan `staff` tidak dapat mengakses route khusus `owner` (misal laporan arus kas & pengaturan Midtrans).

### 1.3 Siklus Akses Login Penghuni Setelah Check-Out
- Saat `leases.status` berubah menjadi `ended` (check-out selesai) dan penghuni tidak memiliki kontrak `active`/`booked` lain:
  - Status akun `users.is_active` **tetap `true` selama 30 hari** dalam mode *read-only* agar mantan penghuni masih dapat login untuk mengunduh kwitansi pembayaran atau memeriksa rincian pengembalian deposit.
  - Penghuni yang tidak memiliki kontrak `active` tidak dapat membuat tiket komplain baru (`tickets`) maupun memicu pembayaran baru (kecuali masih ada tagihan `unpaid`/`overdue` pasca check-out).
  - Setelah 30 hari pasca check-out tanpa tunggakan, Scheduler dapat menonaktifkan `users.is_active = false` (dapat diaktifkan kembali oleh `staff`/`owner` jika penghuni menyewa ulang di masa depan).

---

## 2. Keamanan File Privat & Data Sensitif

### 2.1 Penyimpanan File Sensitif (`local` / `private` disk)
File berikut **dilarang** disimpan di disk `public` atau diakses langsung via symlink `/storage`:
- Foto KTP penghuni (`tenants.id_card_path`) -> `storage/app/private/id-cards/`
- Lampiran foto tiket komplain (`tickets.attachment_paths`) -> `storage/app/private/tickets/`
- Foto nota/struk pengeluaran (`expenses.receipt_path`) -> `storage/app/private/receipts/`

### 2.2 Otorisasi Akses File
Semua file privat disajikan melalui controller khusus (misal `PrivateFileController`) dengan pengecekan Policy:
- **Foto KTP (`id_card_path`):** Hanya dapat diakses oleh `owner`, `staff`, atau `tenant` pemilik KTP tersebut.
- **Lampiran Tiket:** Dapat diakses oleh `owner`, `staff`, atau `tenant` pembuat tiket.
- **Nota Pengeluaran:** Hanya dapat diakses oleh `owner` dan `staff`.

---

## 3. Perlindungan API, Webhook & Rate Limiting

- **Login & Reset Password:** Dibatasi oleh rate limiter bawaan Fortify (maks 5 percobaan per menit per email+IP).
- **Generate Midtrans Snap Token (`POST /tenant/invoices/{id}/pay`):** Dibatasi maks 10 request per menit per user untuk mencegah spam pembuatan transaksi ke API Midtrans.
- **Webhook Midtrans (`POST /api/webhooks/midtrans`):**
  - Dikecualikan dari CSRF middleware, namun wajib lolos verifikasi `signature_key` (`SHA512`) dan validasi `gross_amount` (lihat [billing-dan-midtrans.md](file:///home/Akuma/projects/kosku/docs/billing-dan-midtrans.md)).
  - Dibatasi rate limit longgar (misal 120 request/menit per IP) agar retry resmi Midtrans tidak terblokir.
- **Validasi Upload:** Semua upload gambar dibatasi maksimal `5 MB`, ekstensi `jpg, jpeg, png, webp`, dengan validasi MIME type server-side.

---

## 4. Jejak Audit (Audit Trail) untuk Aksi Finansial

Setiap aksi finansial kritikal wajib menyimpan aktor (`user_id`) dan timestamp:
- `leases.created_by`: Siapa yang membuat kontrak/check-in.
- `payments.recorded_by`: Wajib terisi untuk pembayaran `cash` atau `bank_transfer` manual.
- `expenses.recorded_by`: Wajib terisi saat mencatat pengeluaran; `staff` hanya dapat mengubah/menghapus dalam jendela 24 jam sejak dibuat.
- Perubahan konfigurasi sensitif (`midtrans_server_key`, aturan denda, dan driver WhatsApp di `settings`) hanya boleh dilakukan oleh `owner`.
