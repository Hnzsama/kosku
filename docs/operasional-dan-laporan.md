# Modul Operasional & Laporan

**Dokumen Induk:** [PRD.md](file:///home/Akuma/projects/kosku/docs/PRD.md)  
**Aktor Terkait:** `owner`, `staff`, `tenant`  
**Tabel Terkait:** `tickets`, `expenses`, `announcements`, `rooms`, `leases`, `invoices`, `payments`

---

## 1. Tiket Komplain & Maintenance (`tickets`)

Memungkinkan penghuni melaporkan kerusakan atau keluhan kamar secara terstruktur, dan Staff/Owner melacak penyelesaiannya.

### 1.1 Atribut & Kategori
- **Format Nomor Tiket:** `TKT-YYYYMM-XXXX` (unik).
- **Kategori (`tickets.category`):** `plumbing` (air/pipa), `electrical` (listrik), `ac`, `furniture` (kasur/lemari), `cleanliness` (kebersihan), `security` (keamanan/kunci), `other`.
- **Prioritas (`tickets.priority`):** `low`, `medium`, `high`, `urgent`.
- **Lampiran (`attachment_paths`):** Maksimal 3 foto (JPG/PNG/WebP, maks 5 MB/file) disimpan di `storage/app/private/tickets`.

### 1.2 Siklus Status Tiket (`tickets.status`)

| Status | Deskripsi | Aktor yang Mengubah |
| :--- | :--- | :--- |
| `open` | Tiket baru dibuat oleh penghuni atau Staff. | `tenant`, `staff`, `owner` |
| `in_progress` | Tiket sedang ditangani oleh Staff atau teknisi/tukang. Dapat diisi `assigned_to`. | `staff`, `owner` |
| `resolved` | Perbaikan selesai, `resolution_notes` & `resolved_at` diisi. | `staff`, `owner` |
| `closed` | Tiket ditutup permanen (setelah dikonfirmasi penghuni atau otomatis 7 hari setelah `resolved`). | `tenant`, `staff`, `owner` |

- **Keterkaitan dengan Pengeluaran:** Dari halaman detail tiket yang membutuhkan biaya tukang/sparepart, Staff/Owner dapat langsung menekan tombol **Catat Pengeluaran Terkait** sehingga `expenses.ticket_id` terhubung ke tiket tersebut.

---

## 2. Pengeluaran Operasional Kos (`expenses`)

Mencatat seluruh biaya operasional kos agar Owner dapat memantau arus kas bersih.
- **Kategori (`expenses.category`):** `electricity` (token/tagihan PLN), `water` (PDAM), `internet` (Wi-Fi), `salary` (gaji penjaga/kebersihan), `maintenance` (tukang & material), `cleaning` (alat kebersihan), `tax_retribution` (PBB/sampah/keamanan lingkungan), `other`.
- **Atribut Utama:** `title`, `amount`, `expense_date`, `ticket_id` (opsional), `receipt_path` (foto nota/struk opsional), `notes`, `recorded_by`.
- **Aturan Akses:**
  - `staff` dapat menambah (`create`) dan melihat (`read`) pengeluaran, namun tidak dapat mengubah atau menghapus catatan pengeluaran yang berumur lebih dari 24 jam.
  - `owner` memiliki kontrol penuh (CRUD tanpa batas waktu).

---

## 3. Pengumuman Kos (`announcements`)

Sarana informasi resmi dari pengelola ke penghuni (misal: jadwal pemadaman listrik, fogging, aturan parkir, atau info iuran sampah).
- **Target Audiens (`target_audience`):**
  - `all`: Seluruh penghuni aktif.
  - `floor`: Penghuni di lantai tertentu (`target_meta: {"floors": [1, 2]}`).
  - `specific_rooms`: Penghuni di kamar tertentu (`target_meta: {"room_ids": [1, 5, 8]}`).
- **Fitur:**
  - Dukungan `is_pinned` agar pengumuman penting selalu tampil di bagian atas Portal Penghuni.
  - Opsi *Broadcast* via WhatsApp/Email saat pengumuman dipublikasikan (menggunakan mekanisme Queue yang sama dengan modul notifikasi).

---

## 4. Dashboard Okupansi & Laporan Arus Kas

### 4.1 Dashboard Okupansi & Operasional (Owner & Staff)
Menampilkan metrik real-time pada halaman utama Admin/Staff:
- **Kartu Ringkasan Kamar:** Total kamar, jumlah `occupied`, `available`, `booked`, `maintenance`, serta persentase **Occupancy Rate** (`occupied / (total - maintenance) * 100%`).
- **Tagihan Bulan Berjalan:** Total tagihan lunas (`paid`), menunggu pembayaran (`unpaid` + `pending_payment`), dan menunggak (`overdue`).
- **Daftar Aksi Cepat:**
  - Tagihan jatuh tempo dalam 3 hari ke depan atau sudah `overdue`.
  - Kontrak berjangka (`end_date != null`) yang akan berakhir dalam 14 hari.
  - Tiket komplain berstatus `open` atau `in_progress`.

### 4.2 Laporan Arus Kas / Cash Flow (Khusus Owner)
Menggunakan metode **Cash Basis** (berdasarkan tanggal pembayaran riil `payments.paid_at` dan `expenses.expense_date`):
- **Filter:** Rentang bulan/tahun (bulanan, kuartalan, tahunan).
- **Pemasukan (Cash In):** Total `payments` dengan `status = 'settlement'`, dipecah per metode (`midtrans`, `cash`, `bank_transfer`) dan per tipe invoice (`monthly_rent`, `prorate_rent`, `booking_dp`, `deposit`, `penalty`).
- **Pengeluaran (Cash Out):** Total `expenses` dikelompokkan berdasarkan `expenses.category`.
- **Arus Kas Bersih (Net Cash Flow):** `Total Pemasukan - Total Pengeluaran` disertai grafik tren bulanan 6–12 bulan terakhir.
- **Ekspor Data:** Unduh rekap transaksi pemasukan & pengeluaran dalam format CSV/Excel untuk kebutuhan arsip atau pelaporan pajak Owner.
