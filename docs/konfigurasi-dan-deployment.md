# Konfigurasi Environment, Deployment (aaPanel) & Pengujian

**Dokumen Induk:** [PRD.md](file:///home/Akuma/projects/kosku/docs/PRD.md)  
**Target Infrastruktur:** VPS / Shared Hosting dengan **aaPanel** (Nginx/Apache + PHP 8.5 + MySQL/PostgreSQL + Supervisor)

---

## 1. Konfigurasi Deployment aaPanel (`AAPANEL_DEPLOY`)

Pada struktur deployment aaPanel di mana folder aplikasi (`kosku/`) berada sejajar dengan folder webroot publik (`../`), sistem menyediakan flag environment untuk memindahkan target hasil build Vite dan symlink `storage` keluar dari folder proyek:

### 1.1 Variabel Environment aaPanel
```dotenv
AAPANEL_DEPLOY=true
AAPANEL_PUBLIC_PATH=..
```
- **Jika `AAPANEL_DEPLOY=false` (Default Lokal/Standard):**
  - Vite build (`npm run build`) menghasilkan aset ke `public/build/`.
  - `php artisan storage:link` membuat symlink `public/storage` -> `storage/app/public`.
  - Laravel `public_path()` tetap menunjuk ke `kosku/public`.
- **Jika `AAPANEL_DEPLOY=true` (Mode aaPanel):**
  - Vite build (`npm run build`) otomatis mengarahkan output ke `../build/` (sejajar dengan folder `kosku/`).
  - `php artisan storage:link` membuat symlink `../storage` -> `kosku/storage/app/public`.
  - `AppServiceProvider::configureAaPanelPublicPath()` memanggil `app()->usePublicPath(base_path('..'))` berdasarkan `config('app.aapanel_public_path')`, sehingga Laravel `@vite` dan `asset()` tetap aman meski `php artisan config:cache` aktif.

### 1.2 Checklist Setup di aaPanel
1. Letakkan `index.php`, `.htaccess` (jika Apache), `robots.txt`, dan `favicon.ico` di folder webroot sejajar `kosku/`, lalu arahkan `require` di `index.php` ke `__DIR__.'/kosku/vendor/autoload.php'` dan `__DIR__.'/kosku/bootstrap/app.php'`.
2. Set `AAPANEL_DEPLOY=true` dan `AAPANEL_PUBLIC_PATH=..` di `.env` produksi.
3. Jalankan `npm run build` di dalam folder `kosku/` -> folder `../build/` akan terbuat otomatis.
4. Jalankan `php artisan storage:link` di dalam folder `kosku/` -> symlink `../storage` akan terbuat otomatis.
5. Pastikan **aaPanel Website -> Site Directory** menunjuk ke folder webroot induk (tempat `index.php`, `build/`, dan `storage/` berada) dan **Anti-XSS / Open Basedir** mengizinkan akses ke folder `kosku/`.

---

## 2. Daftar Variabel Environment (`.env`)

Selain variabel standar Laravel (`APP_*`, `DB_*`, `MAIL_*`), modul KosKu membutuhkan konfigurasi berikut:

```dotenv
# Zona Waktu Operasional
APP_TIMEZONE=Asia/Jakarta

# aaPanel Separated Webroot
AAPANEL_DEPLOY=false
AAPANEL_PUBLIC_PATH=..

# Midtrans Payment Gateway
MIDTRANS_IS_PRODUCTION=false
MIDTRANS_MERCHANT_ID=
MIDTRANS_CLIENT_KEY=
MIDTRANS_SERVER_KEY=

# WhatsApp Gateway (fonnte | wablas | wa_cloud | log)
WHATSAPP_DRIVER=log
FONNTE_TOKEN=
WABLAS_TOKEN=
WABLAS_DOMAIN=https://pati.wablas.com
WA_CLOUD_TOKEN=
WA_CLOUD_PHONE_NUMBER_ID=
```

> **Catatan:** Untuk kredensial yang dapat diubah dari UI oleh `owner` (seperti template pesan atau aturan denda), sistem menyimpan nilainya di tabel `settings`, sedangkan kredensial infrastruktur sensitif (seperti `MIDTRANS_SERVER_KEY` dan token SMTP/WA) disarankan tetap melalui `.env` atau dienkripsi dengan Laravel `Crypt` jika disimpan di `settings`.

---

## 3. Setup Queue Worker & Laravel Scheduler di Produksi

Karena tagihan bulanan, denda keterlambatan, dan pengiriman notifikasi H-3/Hari H/H+3 berjalan di background:

### 3.1 Cron Job (aaPanel -> Cron -> Shell Script)
Tambahkan 1 cron job setiap **1 menit**:
```bash
* * * * * cd /www/wwwroot/domain-anda.com/kosku && php artisan schedule:run >> /dev/null 2>&1
```

### 3.2 Supervisor (aaPanel -> App Store -> Supervisor)
Jalankan Queue Worker secara persisten:
- **Command:** `php /www/wwwroot/domain-anda.com/kosku/artisan queue:work database --sleep=3 --tries=3 --max-time=3600`
- **Numprocs:** `1` (cukup untuk skala 15–100 kamar; naikkan ke `2` jika trafik broadcast pengumuman tinggi).
- Pastikan setelah setiap deploy kode baru, jalankan `php artisan queue:restart` agar worker memuat kode terbaru.

---

## 4. Panduan Pengujian (Testing Strategy)

Menggunakan **Pest v5** (`php artisan test`):
- **Database Testing:** Gunakan SQLite in-memory atau MySQL test database terpisah sesuai `phpunit.xml`.
- **Mocking Layanan Eksternal:**
  - Selalu gunakan `Http::fake()` untuk menguji `MidtransService` dan driver WhatsApp (`FonnteDriver`, `WablasDriver`, `WaCloudDriver`) agar test tidak melakukan HTTP call ke internet.
  - Gunakan `Mail::fake()` dan `Queue::fake()` untuk memverifikasi dispatch job pengingat H-3/Hari H/H+3.
- **Skenario Wajib Ditest:**
  1. Check-in dengan `prorate_first_month = true` dan `false`.
  2. Check-out dengan perhitungan potongan deposit dan tunggakan.
  3. Webhook Midtrans: valid `signature_key`, invalid `signature_key` (HTTP `403`), idempotency saat webhook masuk 2x, dan edge case bayar tunai saat payment Midtrans masih `pending`.
  4. RBAC: `tenant` tidak bisa akses endpoint `/admin/*`; `staff` tidak bisa akses laporan arus kas atau mengubah `settings`.
