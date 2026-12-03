# KosKu — Product Requirements Document (PRD)

**Versi Dokumen:** 1.0  
**Target Skala:** Kos-kosan Menengah (15–100 kamar, 1 properti utama pada MVP)  
**Tech Stack:** Laravel 13 + React 19 (Inertia.js v3) + Tailwind CSS v4 + MySQL/PostgreSQL + Midtrans + SMTP & WhatsApp Gateway  

---

## 1. Ringkasan Produk & Tujuan Bisnis

### 1.1 Latar Belakang
Pengelolaan kos-kosan skala menengah (15–100 kamar) sering terkendala pencatatan manual (Excel/buku tulis, transfer WhatsApp tanpa rekonsiliasi otomatis, dan lupa menagih atau mencatat uang sewa/deposit). Akibatnya, pemilik kos sulit mengetahui arus kas riil, tingkat okupansi terkini, tunggakan penghuni, serta progres penanganan komplain.

**KosKu** adalah aplikasi web terpusat berbasis Laravel + React (Inertia.js) untuk mendigitalisasi operasional kos secara menyeluruh—mulai dari manajemen kamar & inventaris, siklus hidup penghuni (booking hingga check-out), penagihan otomatis & pembayaran via Midtrans, pengingat jatuh tempo multi-kanal (Email & WhatsApp), hingga laporan arus kas dan komplain penghuni.

### 1.2 Tujuan Bisnis & Metrik Keberhasilan
| Tujuan | Metrik Target |
| :--- | :--- |
| Mempercepat penagihan & rekonsiliasi pembayaran | >= 80% tagihan bulanan lunas sebelum H+3 jatuh tempo; rekonsiliasi pembayaran online 100% otomatis via webhook. |
| Mengurangi beban kerja manual staff | Waktu administrasi check-in/out & rekap bulanan berkurang >= 60%. |
| Transparansi keuangan untuk Owner | Laporan okupansi, pemasukan sewa, pengeluaran operasional, dan arus kas bersih tersedia real-time. |
| Meningkatkan kepuasan penghuni | Penghuni dapat cek tagihan, bayar via QRIS/VA, dan melapor kerusakan langsung dari Portal Penghuni. |

---

## 2. Batasan Ruang Lingkup: MVP vs Phase 2

### 2.1 MVP (Phase 1)
- **Single-Property Management:** Mendukung 1 properti kos dengan pengelompokan lantai/blok hingga 100 kamar.
- **Manajemen Kamar & Inventaris:** Tipe kamar, harga standar/override, status kamar (`available`, `occupied`, `booked`, `maintenance`), dan checklist inventaris saat check-in & check-out.
- **Siklus Penghuni:** Booking/DP, konversi booking ke check-in, kontrak sewa (`leases`) dengan dukungan prorata bulan pertama, perpanjangan otomatis/manual, check-out, dan perhitungan pengembalian/potongan deposit.
- **Billing & Pembayaran:** Generate tagihan bulanan otomatis (Scheduler), tagihan manual/denda, pembayaran online via **Midtrans Snap** (VA, QRIS, e-wallet) dengan verifikasi webhook, serta catat bayar tunai/transfer manual oleh Staff.
- **Notifikasi Pengingat Pembayaran:** Pengingat otomatis H-3, Hari H, dan H+3 via **SMTP (Email)** dan **WhatsApp Gateway** (abstraksi adapter untuk Fonnte / Wablas / WA Cloud API), lengkap dengan `notification_logs` dan mekanisme retry.
- **Operasional & Laporan:** Tiket komplain/maintenance, pencatatan pengeluaran operasional, pengumuman kos, serta dashboard okupansi & arus kas (pemasukan vs pengeluaran).
- **Portal Penghuni:** Login mandiri untuk melihat kontrak & kamar, riwayat tagihan, tombol bayar Midtrans, unduh kwitansi PDF/cetak, pengumuman, dan pengajuan tiket komplain.

### 2.2 Phase 2 (Di Luar Scope MVP)
- Multi-properti / multi-cabang kos dalam satu akun Owner.
- Integrasi smart lock (kunci pintu IoT) & meteran listrik prabayar/pascabayar otomatis (PLN API / IoT).
- Pembukuan akuntansi lengkap (neraca, laba rugi akrual, penyusutan aset).
- Mobile app native (iOS/Android) — MVP menggunakan responsive web (PWA-ready).
- Layanan tambahan berbayar (laundry, katering, parkir berlangganan) sebagai add-on tagihan berulang.

---

## 3. Definisi Role & Hak Akses

Sistem menggunakan kolom `role` pada tabel `users` dengan 3 peran utama:

| Role | Identifier (`users.role`) | Deskripsi |
| :--- | :--- | :--- |
| **Owner** | `owner` | Pemilik kos dengan akses penuh ke seluruh data, konfigurasi sistem, manajemen staff, dan laporan finansial. |
| **Penjaga Kos (Staff)** | `staff` | Operator harian yang mengelola kamar, penghuni, pembayaran tunai, tiket komplain, dan pengeluaran operasional harian. |
| **Penghuni (Tenant)** | `tenant` | Penyewa kamar aktif (atau terdaftar saat booking) yang mengakses Portal Penghuni untuk kebutuhan pribadi. |

### 3.1 Matriks Hak Akses (RBAC)

| Modul / Fitur | Owner (`owner`) | Penjaga Kos (`staff`) | Penghuni (`tenant`) |
| :--- | :---: | :---: | :---: |
| **Dashboard Okupansi & Ringkasan** | Penuh (semua metrik & arus kas) | Terbatas (okupansi, tagihan jatuh tempo, tiket terbuka — tanpa total laba bersih) | Tidak (hanya ringkasan kamar & tagihan sendiri) |
| **Tipe Kamar & Harga Dasar** | CRUD | Read Only | Tidak |
| **Kamar & Inventaris** | CRUD | Read & Update status/inventaris | Read Only (kamar sendiri) |
| **Booking, Check-in, Perpanjangan, Check-out** | CRUD | CRUD | Read Only (kontrak sendiri) |
| **Generate Tagihan & Denda** | CRUD | Create & Read (tidak bisa hapus invoice historis) | Read Only (tagihan sendiri) |
| **Catat Pembayaran Tunai / Transfer Manual** | Create & Read | Create & Read | Tidak |
| **Pembayaran Online (Midtrans Snap)** | Monitor | Monitor | Create (bayar tagihan sendiri) |
| **Pengaturan Midtrans, Denda & Gateway WA** | CRUD | Tidak | Tidak |
| **Log Notifikasi (`notification_logs`)** | Read & Retry Manual | Read Only | Tidak |
| **Tiket Komplain / Maintenance** | CRUD & Assign | Read, Update status, & Resolve | Create & Read (tiket sendiri) |
| **Pengeluaran Operasional (`expenses`)** | CRUD (termasuk Edit/Hapus) | Create & Read (tidak bisa hapus/ubah data > 24 jam) | Tidak |
| **Pengumuman Kos (`announcements`)** | CRUD | CRUD | Read Only |
| **Manajemen Akun Staff** | CRUD | Tidak | Tidak |

---

## 4. Daftar Modul & Dokumen Spesifikasi

Semua dokumen di bawah ini menggunakan penamaan tabel, status, dan role yang konsisten:

1. **[Kamar & Penghuni](file:///home/Akuma/projects/kosku/docs/kamar-dan-penghuni.md)**  
   Spesifikasi manajemen tipe kamar, unit kamar, inventaris barang, alur booking/DP, check-in, perpanjangan sewa, check-out, dan pengelolaan deposit.
2. **[Billing & Integrasi Midtrans](file:///home/Akuma/projects/kosku/docs/billing-dan-midtrans.md)**  
   Spesifikasi generate tagihan bulanan/prorata, denda keterlambatan, pembayaran tunai/manual, sequence diagram Midtrans Snap & webhook, verifikasi `signature_key`, idempotency, dan penanganan edge cases.
3. **[Notifikasi Pembayaran](file:///home/Akuma/projects/kosku/docs/notifikasi-pembayaran.md)**  
   Spesifikasi Laravel Scheduler & Queue untuk pengingat H-3, Hari H, dan H+3 via SMTP & WhatsApp Gateway, desain driver/adapter, variabel template, `notification_logs`, dan mekanisme retry.
4. **[Operasional & Laporan](file:///home/Akuma/projects/kosku/docs/operasional-dan-laporan.md)**  
   Spesifikasi tiket komplain/maintenance, pencatatan pengeluaran operasional, pengumuman kos, serta dashboard okupansi & arus kas.
5. **[Arsitektur & Database](file:///home/Akuma/projects/kosku/docs/arsitektur-dan-database.md)**  
   Diagram ERD (Mermaid), skema tabel inti & relasi, struktur folder Laravel 13 + React Inertia v3, daftar halaman utama Admin/Staff & Portal Penghuni, serta milestone pengerjaan.
6. **[Autentikasi, Onboarding & Keamanan](file:///home/Akuma/projects/kosku/docs/auth-dan-keamanan.md)**  
   Aturan provisioning akun penghuni, siklus akses pasca check-out, keamanan file privat (KTP/lampiran/nota), rate limiting, dan jejak audit.
7. **[Konfigurasi, Deployment aaPanel & Pengujian](file:///home/Akuma/projects/kosku/docs/konfigurasi-dan-deployment.md)**  
   Konfigurasi `AAPANEL_DEPLOY` (`../build` & `../storage`), daftar `.env`, setup Cron Scheduler & Supervisor Queue Worker, serta strategi testing Pest.
