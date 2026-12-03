# Modul Notifikasi Pembayaran

**Dokumen Induk:** [PRD.md](file:///home/Akuma/projects/kosku/docs/PRD.md)  
**Aktor Terkait:** Laravel Scheduler, Queue Worker, `owner`, `staff`, `tenant`  
**Tabel Terkait:** `invoices`, `tenants`, `users`, `notification_logs`, `settings`

---

## 1. Jadwal Pengingat Otomatis (Laravel Scheduler & Queue)

Pengiriman notifikasi berjalan secara **asynchronous** melalui Laravel Queue agar proses Scheduler tidak terhambat oleh latensi API pihak ketiga.

### 1.1 Titik Pemicu Scheduler (`routes/console.php`)
Command `notifications:send-payment-reminders` dijalankan setiap hari pukul **08:00 WIB** (jam yang wajar agar tidak mengganggu penghuni di tengah malam):

| `template_key` | Kondisi Tagihan | Kanal Default |
| :--- | :--- | :--- |
| `reminder_h_minus_3` | `invoices.status IN ('unpaid', 'pending_payment')` dan `due_date = today + 3 hari` | WhatsApp & Email |
| `reminder_due_date` | `invoices.status IN ('unpaid', 'pending_payment')` dan `due_date = today` | WhatsApp & Email |
| `reminder_h_plus_3` | `invoices.status IN ('unpaid', 'pending_payment', 'overdue')` dan `due_date = today - 3 hari` | WhatsApp & Email |
| `payment_success` | Dipicu secara *event-driven* saat invoice berubah menjadi `paid` | WhatsApp & Email |
| `announcement` | Dipicu saat `announcements` baru dipublikasikan (opsional sesuai pilihan pembuat) | WhatsApp / Email |

### 1.2 Pencegahan Pengiriman Ganda (Idempotency Pengingat)
Sebelum men-dispatch Job untuk `(invoice_id, template_key, channel)`, Scheduler memeriksa tabel `notification_logs`:
- Jika sudah ada record dengan `(invoice_id, template_key, channel)` yang berstatus `queued` atau `sent`, Job **tidak** di-dispatch ulang.
- Jika penghuni tidak memiliki email atau nomor WhatsApp yang valid, kanal tersebut dilewati dan tidak menghasilkan error berulang.

---

## 2. Arsitektur Driver / Adapter Notifikasi

Agar sistem tidak terkunci pada satu vendor WhatsApp Gateway, pengiriman notifikasi menggunakan pola **Contract + Driver/Manager** di Laravel (`App\Services\Notifications`):

### 2.1 Struktur Interface & Driver
```text
app/Services/Notifications/
├── Contracts/
│   ├── NotificationChannelInterface.php   // send(string $recipient, string $subject, string $body, array $meta = []): NotificationResult
│   └── WhatsAppDriverInterface.php        // sendMessage(string $phone, string $message): ProviderResponse
├── Channels/
│   ├── EmailChannel.php                   // Menggunakan Laravel Mail (SMTP)
│   └── WhatsAppChannel.php                // Mendelegasikan ke WhatsAppDriverInterface aktif
├── Drivers/
│   ├── FonnteDriver.php                   // Implementasi HTTP API Fonnte
│   ├── WablasDriver.php                   // Implementasi HTTP API Wablas
│   ├── WaCloudDriver.php                  // Implementasi Meta WhatsApp Cloud API
│   └── LogOnlyDriver.php                  // Driver lokal/testing (menulis ke laravel.log)
└── WhatsAppManager.php                    // Resolve driver berdasarkan settings/config ('fonnte' | 'wablas' | 'wa_cloud' | 'log')
```

### 2.2 Normalisasi Nomor Telepon
Semua driver WhatsApp menerima nomor yang sudah dinormalisasi oleh helper `PhoneNormalizer`:
- Mengubah awalan `08...` atau `+628...` menjadi format standar `628...` (tanpa tanda `+`, spasi, atau strip) sebelum dikirim ke API gateway.

---

## 3. Daftar Variabel Template Pesan

Template pesan dapat dikustomisasi oleh `owner` melalui menu Pengaturan Notifikasi (`settings` dengan `group = 'notification'`) menggunakan placeholder berikut:

| Variabel | Deskripsi | Contoh Nilai |
| :--- | :--- | :--- |
| `{tenant_name}` | Nama lengkap penghuni | `Budi Santoso` |
| `{room_code}` | Kode unit kamar | `A-102` |
| `{invoice_number}` | Nomor invoice | `INV-202612-0015` |
| `{period_month}` | Periode bulan tagihan (format terbaca) | `Desember 2026` |
| `{amount}` | Nominal pokok tagihan (format Rupiah) | `Rp 1.500.000` |
| `{late_fee}` | Nominal denda jika ada | `Rp 30.000` |
| `{total_amount}` | Total tagihan yang harus dibayar | `Rp 1.530.000` |
| `{due_date}` | Tanggal jatuh tempo | `10 Desember 2026` |
| `{payment_url}` | Tautan langsung ke halaman bayar Portal Penghuni | `https://kosku.app/tenant/invoices/15` |
| `{kos_name}` | Nama properti kos dari `settings` | `Kos Melati Indah` |

**Contoh Template `reminder_h_minus_3` (WhatsApp):**
> Halo *{tenant_name}* (Kamar *{room_code}*),  
> Ini adalah pengingat tagihan sewa *{kos_name}* periode *{period_month}* sebesar *{total_amount}* (No. `{invoice_number}`) yang akan jatuh tempo pada *{due_date}*.  
>   
> Pembayaran praktis via QRIS/VA dapat dilakukan melalui tautan berikut:  
> {payment_url}  
>   
> Terima kasih.

---

## 4. Pencatatan `notification_logs` & Mekanisme Retry

### 4.1 Siklus `notification_logs`
1. Saat Job di-dispatch, sistem membuat row `notification_logs` dengan `status = 'queued'`, `attempts = 0`, `provider` sesuai driver aktif (`smtp`, `fonnte`, `wablas`, `wa_cloud`), dan `payload` berisi snapshot isi pesan.
2. Saat Job dijalankan oleh Queue Worker (`SendPaymentNotificationJob`):
   - `attempts` di-increment.
   - Jika berhasil: `status = 'sent'`, `provider_message_id` diisi ID dari response gateway (jika ada), `sent_at = now()`, `error_message = null`.
   - Jika gagal (HTTP timeout, 5xx dari gateway, atau SMTP error): `error_message` diperbarui dan Job melempar exception agar ditangani mekanisme retry Laravel Queue.

### 4.2 Kebijakan Retry & Penanganan Kegagalan Permanen
- **Konfigurasi Job (`SendPaymentNotificationJob`):**
  - `$tries = 3`
  - `$backoff = [60, 300, 900]` (coba ulang setelah 1 menit, 5 menit, dan 15 menit).
  - `$timeout = 30` detik per percobaan.
- **Jika gagal setelah 3 kali percobaan (`failed()` hook):**
  - Status di `notification_logs` diubah menjadi `'failed'` dengan `error_message` terakhir.
  - Sistem menampilkan badge peringatan di Dashboard Admin/Staff (*"Ada X notifikasi gagal terkirim"*).
  - Owner/Staff dapat membuka halaman **Log Notifikasi** dan menekan tombol **Kirim Ulang (Retry Manual)** yang akan membuat Job baru untuk `notification_logs` tersebut.
