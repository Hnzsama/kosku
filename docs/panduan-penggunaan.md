# Panduan Penggunaan KosKu (Semua Role)

Dokumen ini berisi tutorial penggunaan lengkap aplikasi **KosKu** untuk ketiga role: **Owner (Pemilik Kos)**, **Staff (Penjaga Kos)**, dan **Penghuni (Tenant)**.

---

## 1. Akun Demo & Login

Buka halaman login aplikasi, lalu masuk menggunakan salah satu akun demo berikut (password default: `password`):

| Role | Email | Password | Area Akses |
| :--- | :--- | :--- | :--- |
| **Owner** | `owner@kosku.test` | `password` | Panel Admin penuh + Administrasi Owner (`/admin/dashboard`) |
| **Staff** | `staff@kosku.test` | `password` | Panel Admin operasional harian sesuai izin (`/admin/dashboard`) |
| **Penghuni** | `tenant@kosku.test` | `password` | Portal Penghuni (`/tenant/dashboard`) |

> [!TIP]
> Setiap role otomatis diarahkan ke halaman utama masing-masing setelah login.

---

## 2. Panduan untuk Owner (Pemilik Kos)

Owner memiliki akses penuh terhadap seluruh data, laporan keuangan, manajemen staff, pengaturan kos, dan matriks hak akses role.

### A. Dashboard Admin (`/admin/dashboard`)
1. **Ringkasan Keuangan Bulan Ini**: melihat Pemasukan lunas, Pengeluaran operasional, dan Arus Kas Bersih.
2. **4 Grafik Visual**:
   - **Tren Arus Kas 6 Bulan Terakhir** (*Area Chart*)
   - **Okupansi Kamar** (*Radial Gauge Chart*)
   - **Status Tagihan** (*Donut Chart*)
   - **Hunian per Tipe Kamar** (*Horizontal Stacked Bar Chart*)
3. **Tindak Lanjut Cepat**: daftar Tagihan Perlu Tindak Lanjut, Pembayaran Masuk Terbaru, Tiket Komplain Aktif, serta pengumuman aktif.

### B. Kelola Tipe & Unit Kamar
1. **Tipe Kamar (`/admin/room-types`)**:
   - Tambah tipe kamar (mis. *Standard Non-AC*, *Deluxe AC*, *VIP Suite*), tarif bulanan dasar, deposit, dan daftar fasilitas.
2. **Unit Kamar, Foto & Inventaris (`/admin/rooms`)**:
   - Gunakan tampilan **Grid** atau **Tabel** untuk memantau status unit (`Tersedia`, `Terisi`, `Booked`, `Perbaikan`).
   - Klik ikon foto pada kamar untuk mengunggah hingga **10 foto kamar** (dilengkapi fitur **Crop 3:2** sebelum unggah dan otomatis dikonversi ke format **WebP** ukuran standar `1200×800 px`).
   - Klik ikon inventaris pada kamar untuk mencatat barang di dalam kamar beserta kondisinya (`Baik`, `Cukup`, `Perlu Perbaikan`).

### C. Penghuni & Kontrak Sewa
1. **Penghuni (`/admin/tenants`)**:
   - Tambah data penghuni baru (akun login penghuni otomatis dibuat) atau edit profil, kontak darurat, dan foto KTP.
2. **Kontrak & Sewa (`/admin/leases`)**:
   - **Booking**: pesan kamar untuk calon penghuni sebelum tanggal masuk.
   - **Check-in**: aktifkan kontrak sewa, catat snapshot inventaris awal, dan ubah status kamar menjadi `Terisi`.
   - **Check-out**: selesaikan kontrak, hitung pengembalian/potongan deposit jika ada kerusakan, dan kembalikan status kamar menjadi `Tersedia`.
3. **Jadwal Kunjungan Kamar (`/admin/visits`)**:
   - Kelola permintaan survei kamar yang diajukan calon penghuni dari web: **Setujui**, **Tunda / Jadwal Ulang** (disertai estimasi tanggal & jam baru), atau **Tolak** beserta alasan/catatan untuk penghuni.

### D. Keuangan, Pengeluaran & Laporan Arus Kas
1. **Tagihan & Bayar (`/admin/invoices`)**:
   - Terbitkan tagihan manual/tambahan atau catat **Pembayaran Tunai / Transfer Manual**.
   - Klik **Lihat Struk** pada tagihan yang sudah lunas untuk membuka **Struk Digital** lengkap dengan kode verifikasi dan **barcode Code-39**, serta klik **Cetak / Unduh PDF Struk** untuk menghasilkan PDF ukuran struk thermal **80mm** dari backend.
   - Owner dapat membatalkan tagihan (`Batalkan`) jika ada kesalahan penerbitan.
2. **Pengeluaran (`/admin/expenses`)**:
   - Catat biaya operasional (Listrik/PLN, Air/PDAM, Internet, Perawatan, Kebersihan, Gaji Staff, dll.) beserta foto nota/struk.
3. **Laporan Arus Kas (`/admin/reports/cash-flow`)** *(Khusus Owner)*:
   - Filter periode menggunakan **Rentang Tanggal** (`Hari Ini`, `Minggu Ini`, `Bulan Ini`, `Tahun Ini`, atau pilih rentang kustom).
   - Klik **Ekspor CSV** untuk mengunduh rekap mutasi pemasukan dan pengeluaran ke Excel.

### E. Operasional, Staff, Role & Pengaturan
1. **Tiket Komplain (`/admin/tickets`)**: tugaskan tiket ke Staff dan perbarui progres hingga selesai.
2. **Pengumuman (`/admin/announcements`)**: buat pengumuman untuk seluruh penghuni dan sematkan (*Pin*) pengumuman penting.
3. **Log Notifikasi (`/admin/notifications`)**: pantau riwayat pengiriman WA/Email; Owner dapat klik **Antrekan Ulang** pada log yang berstatus `Gagal`.
4. **Manajemen Staff (`/admin/staff`)** *(Khusus Owner)*: tambah akun penjaga kos, reset password, atau aktifkan/nonaktifkan akun.
5. **Batasan Role (`/admin/roles`)** *(Khusus Owner)*:
   - Klik tombol **C / R / U / D** pada baris modul untuk mengatur izin **Staff** dan **Penghuni**.
   - Jika izin **Read (`R`)** dimatikan, menu modul tersebut otomatis hilang dari sidebar Staff atau Portal Penghuni.
   - Klik **Simpan Perubahan** atau **Reset Default** kapan saja.
6. **Pengaturan Kos (`/admin/settings`)** *(Khusus Owner)*:
   - Ubah **Nama Kos** (otomatis memperbarui nama di sidebar/header aplikasi), alamat, nomor WA, **Contact Person** (nama, nomor telepon, dan WhatsApp yang tampil di Portal Penghuni), kebijakan **Denda Keterlambatan**, serta template pesan pengingat H-3, Hari H, dan H+3.

---

## 3. Panduan untuk Staff (Penjaga Kos)

Staff menggunakan panel admin untuk operasional harian dengan batasan keamanan yang dikontrol oleh Owner.

### Tugas Harian Staff
1. **Cek Dashboard**: pantau kamar kosong, tagihan jatuh tempo, dan komplain baru yang masuk.
2. **Terima Tamu (Kunjungan, Booking & Check-in)**:
   - Tindak lanjuti permintaan survei di **Jadwal Kunjungan** (setujui, jadwalkan ulang dengan estimasi jam baru, atau tolak dengan alasan).
   - Daftarkan calon penghuni di **Penghuni**, lalu lakukan **Booking** atau **Check-in** di **Kontrak & Sewa**.
3. **Terima Pembayaran Tunai & Struk Digital**:
   - Buka **Tagihan & Bayar**, cari tagihan penghuni, lalu klik **Catat Bayar** untuk pembayaran tunai di tempat.
   - Setelah lunas, klik **Lihat Struk** untuk memverifikasi keabsahan pembayaran atau mencetak PDF struk 80mm.
4. **Tangani Komplain & Inventaris**:
   - Cek **Tiket Komplain**, ubah status ke `Diproses` saat dikerjakan, dan isi catatan penyelesaian saat `Selesai`.
   - Perbarui status unit kamar atau kondisi barang inventaris di **Unit Kamar**.
5. **Catat Pengeluaran Harian**:
   - Input pembelian token listrik, perlengkapan kebersihan, atau perbaikan di **Pengeluaran**.
   - *Catatan*: Secara default, Staff hanya dapat mengedit atau menghapus pengeluaran yang dicatatnya sendiri maksimal **24 jam** setelah dibuat.

> [!NOTE]
> Menu yang tidak tampil di sidebar Staff (seperti *Tipe Kamar*, *Laporan Arus Kas*, *Manajemen Staff*, dan *Pengaturan Kos*) berarti dibatasi oleh Owner melalui **Batasan Role**.

---

## 4. Panduan untuk Penghuni (Tenant)

Penghuni mengakses **Portal Penghuni** dengan tampilan khusus user:
- **Desktop**: navigasi atas (*Beranda*, *Kamar*, *Tagihan*, *Komplain*, *Info*, dan menu *Akun*).
- **Mobile**: navigasi bawah (*Bottom Navigation*) yang praktis dijangkau ibu jari.

### A. Beranda (`/tenant/dashboard`)
- Melihat ringkasan **Kamar & Kontrak** (nomor kamar, tipe, lantai, tarif bulanan, tanggal jatuh tempo).
- Melihat daftar ringkas tagihan aktif, pengumuman penting, dan status komplain terakhir.

### B. Eksplorasi Kamar, Kunjungan & Booking Mandiri (`/tenant/rooms`)
1. **Jelajahi Kamar Tersedia**: filter kamar berdasarkan tipe atau status ketersediaan, lihat galeri foto kamar, harga sewa, nominal deposit, dan ringkasan fasilitas.
2. **Detail & Fasilitas Kamar**: klik tombol **Detail & Fasilitas Kamar** pada kartu kamar untuk melihat deskripsi tipe kamar, seluruh fasilitas, serta daftar inventaris/perlengkapan di dalam kamar beserta kondisinya.
3. **Jadwalkan Kunjungan**: klik **Kunjungan**, pilih tanggal dan jam survei yang diinginkan. Pantau status pengajuan (*Menunggu Konfirmasi*, *Disetujui*, *Ditunda / Jadwal Ulang* beserta estimasi waktu baru, atau *Ditolak* beserta alasannya) di bagian riwayat kunjungan.
4. **Booking Mandiri via Web**: klik **Booking** pada kamar yang tersedia dan pilih rencana tanggal masuk. Sistem otomatis membuat kontrak booking dan menerbitkan tagihan DP Booking yang dapat langsung dibayar online.
5. **Hubungi Contact Person**: klik tombol Telepon atau WhatsApp pada kartu **Contact Person** jika membutuhkan informasi tambahan.

### C. Membayar Tagihan & Struk Digital (`/tenant/invoices`, `/tenant/invoices/{id}/pay`, & `/tenant/payments/{id}/receipt`)
1. Buka menu **Tagihan**, lalu klik **Bayar Sekarang** pada tagihan yang berstatus *Belum Bayar* atau *Jatuh Tempo* (termasuk tagihan DP Booking).
2. Pada halaman **Pembayaran Tagihan**, pilih metode pembayaran:
   - **QRIS** (Semua E-Wallet & Mobile Banking) — **Biaya Admin 0,7%**
   - **BCA Virtual Account** — **Biaya Admin Rp 4.000**
   - **BRI Virtual Account** — **Biaya Admin Rp 4.000**
3. Periksa rincian **Tagihan Pokok + Biaya Admin = Total Pembayaran**, lalu klik **Tampilkan Kode Pembayaran**.
4. Selesaikan pembayaran:
   - Untuk **QRIS**: scan gambar QRIS yang tampil langsung di layar menggunakan aplikasi e-wallet/m-banking.
   - Untuk **VA BCA / VA BRI**: klik **Salin VA** dan **Salin Nominal**, lalu transfer melalui m-Banking atau ATM.
5. Klik **Cek Status Pembayaran** jika ingin memverifikasi status pelunasan secara langsung.
6. **Struk Digital & PDF 80mm**: pada tagihan yang sudah lunas, klik **Lihat Struk** untuk melihat bukti pembayaran sah lengkap dengan kode verifikasi digital dan **barcode Code-39**, lalu klik **Cetak / Unduh PDF Struk** untuk mengunduh PDF ukuran struk 80mm.

### D. Mengajukan Komplain (`/tenant/tickets`)
1. Buka menu **Komplain**, klik **Ajukan Komplain** (atau tombol **+ Baru**).
2. Isi **Judul Keluhan**, pilih **Kategori** (*AC*, *Listrik*, *Air*, *WiFi*, dll.), dan jelaskan **Detail Kendala**.
3. Pantau status komplain (*Menunggu* → *Diproses* → *Selesai*) beserta catatan dari penjaga kos.

### E. Pengumuman & Profil (`/tenant/announcements` & `/tenant/profile`)
1. **Info**: baca pengumuman terbaru dan info penting yang disematkan pengelola kos.
2. **Akun**: perbarui nama, email, nomor WhatsApp, pekerjaan/kampus, kontak darurat, ubah password, atau ganti tema (*Terang / Gelap / Sistem*).
