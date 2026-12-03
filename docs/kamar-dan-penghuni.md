# Modul Kamar & Penghuni

**Dokumen Induk:** [PRD.md](file:///home/Akuma/projects/kosku/docs/PRD.md)  
**Aktor Terkait:** `owner`, `staff`, `tenant`  
**Tabel Terkait:** `room_types`, `rooms`, `room_inventories`, `tenants`, `leases`, `invoices`

---

## 1. Manajemen Tipe Kamar, Unit Kamar & Inventaris

### 1.1 Tipe Kamar (`room_types`)
Digunakan untuk mengelompokkan kamar dengan spesifikasi dan tarif standar yang sama (misal: *Standard Non-AC*, *Deluxe AC*, *VIP Balkon*).
- **Atribut Utama:** `name`, `description`, `base_monthly_price` (integer/decimal tanpa pecahan rupiah), `deposit_amount` (default uang jaminan untuk tipe ini), `facilities` (JSON array, misal `["AC", "Kamar Mandi Dalam", "Kasur Queen", "Meja Belajar"]`).
- **Aturan Bisnis:**
  - Tipe kamar tidak dapat dihapus jika masih memiliki unit kamar (`rooms`) yang terhubung.
  - Perubahan `base_monthly_price` pada `room_types` **tidak** otomatis mengubah `monthly_rent` pada kontrak (`leases`) yang sudah `active`. Harga baru berlaku untuk kontrak baru atau saat perpanjangan dengan penyesuaian tarif.

### 1.2 Unit Kamar (`rooms`)
Merepresentasikan kamar fisik (15–100 kamar).
- **Atribut Utama:** `room_type_id`, `code` (unik, misal `A-101`, `B-205`), `floor` (integer, misal `1`, `2`), `monthly_price` (nullable — jika diisi, menimpa `base_monthly_price` tipe kamar), `status`, `notes`.
- **Daftar Status Kamar (`rooms.status`):**

| Status | Deskripsi | Transisi yang Diizinkan |
| :--- | :--- | :--- |
| `available` | Kamar kosong, bersih, dan siap huni. | -> `booked` (saat booking DP dibuat)<br>-> `occupied` (saat direct check-in)<br>-> `maintenance` (jika perlu perbaikan) |
| `booked` | Kamar sudah dipesan oleh calon penghuni dengan status DP. | -> `occupied` (saat check-in)<br>-> `available` (jika booking dibatalkan) |
| `occupied` | Kamar sedang ditempati oleh penghuni dengan kontrak `active`. | -> `available` (saat check-out selesai & kamar layak)<br>-> `maintenance` (saat check-out namun butuh perbaikan) |
| `maintenance` | Kamar sedang diperbaiki/renovasi dan tidak dapat disewa. | -> `available` (setelah perbaikan selesai) |

### 1.3 Inventaris Kamar (`room_inventories`)
Mencatat daftar aset di dalam setiap kamar (misal: Kasur, Lemari, AC, Remote AC, Kunci Kamar, Kursi).
- **Atribut Utama:** `room_id`, `item_name`, `quantity`, `condition` (`good`, `fair`, `damaged`), `notes`.
- **Snapshot Inventaris:**
  - Saat **check-in**, sistem menyalin daftar `room_inventories` kamar tersebut ke kolom `leases.check_in_inventory_snapshot` (JSON) sebagai bukti kondisi awal yang disetujui penghuni.
  - Saat **check-out**, Staff memeriksa ulang setiap item dan menyimpan kondisi akhir ke `leases.check_out_inventory_snapshot` (JSON). Jika ada item rusak (`damaged`) atau hilang, Staff dapat mencatat potongan deposit (`deposit_deduction`).

---

## 2. Profil Penghuni (`tenants`)

Setiap penghuni memiliki akun di tabel `users` (`role = 'tenant'`) yang terhubung 1-to-1 dengan tabel `tenants`.
- **Atribut Utama:** `user_id`, `nik` (16 digit KTP, unik/tervalidasi), `emergency_contact_name`, `emergency_contact_phone`, `occupation` (Mahasiswa / Karyawan / Wiraswasta / Lainnya), `id_card_path` (foto KTP tersimpan di private storage `storage/app/private/id-cards`), `notes`.
- **Keamanan Data:** Foto KTP (`id_card_path`) tidak boleh diletakkan di `public/storage`. Hanya dapat diakses oleh `owner`, `staff`, atau penghuni pemilik data melalui signed/authenticated controller route.

---

## 3. Siklus Hidup Kontrak Sewa (`leases`)

Satu unit kamar hanya boleh memiliki **maksimal 1 kontrak** dengan status `booked` atau `active` pada satu waktu.

### 3.1 Status Kontrak (`leases.status`)
- `booked`: Calon penghuni sudah memesan kamar (menunggu pelunasan DP atau menunggu tanggal check-in).
- `active`: Penghuni sudah check-in dan menempati kamar.
- `ended`: Kontrak selesai (penghuni sudah check-out).
- `cancelled`: Booking dibatalkan sebelum check-in terjadi.

### 3.2 Alur Booking / DP
1. Staff/Owner memilih kamar berstatus `available` dan memilih/membuat profil penghuni (`users` + `tenants`).
2. Staff mengisi `booking_date`, rencana `check_in_date`, `monthly_rent`, `deposit_amount`, serta nominal DP booking.
3. Sistem membuat record `leases` dengan `status = 'booked'` dan mengubah `rooms.status` menjadi `'booked'`.
4. Sistem otomatis membuat invoice bertipe `booking_dp` (`invoices.type = 'booking_dp'`).
5. Pembayaran DP dapat dilakukan tunai/transfer oleh Staff atau via Midtrans oleh calon penghuni.
6. **Pembatalan Booking:** Jika calon penghuni membatalkan sebelum check-in (atau melewati batas waktu hangus yang ditentukan), Staff mengubah `leases.status` menjadi `'cancelled'`, invoice `booking_dp` yang masih `unpaid` dibatalkan (`cancelled`), dan `rooms.status` kembali ke `'available'`.

### 3.3 Alur Check-In
Dapat dilakukan dari status `booked` maupun langsung dari kamar `available` (*walk-in*).
1. Staff memverifikasi data penghuni (termasuk foto KTP & kontak darurat).
2. Staff mengisi `check_in_date`, `due_day` (tanggal jatuh tempo bulanan, misal tanggal masuk atau tanggal 1/5/10 — rentang `1..28` agar aman di bulan Februari), dan opsi `prorate_first_month` (boolean).
3. Staff melakukan verifikasi kondisi inventaris kamar -> tersimpan ke `leases.check_in_inventory_snapshot`.
4. Sistem mengubah `leases.status = 'active'` dan `rooms.status = 'occupied'`.
5. **Tagihan Awal saat Check-In:**
   - Jika `prorate_first_month = true` (penghuni masuk di tengah bulan dan jatuh tempo diseragamkan ke tanggal tertentu, misal tanggal 1), sistem membuat invoice bertipe `prorate_rent` (rumus perhitungan dijelaskan di [billing-dan-midtrans.md](file:///home/Akuma/projects/kosku/docs/billing-dan-midtrans.md)).
   - Jika `prorate_first_month = false`, sistem membuat invoice bertipe `monthly_rent` untuk bulan pertama (dikurangi DP yang sudah dibayar pada invoice `booking_dp` jika DP bersifat memotong sewa pertama).
   - Jika `deposit_amount > 0` dan belum lunas, sistem membuat invoice bertipe `deposit`.

### 3.4 Perpanjangan Sewa
Pada kos bulanan, kontrak berjalan secara **rolling monthly** selama `leases.status = 'active'` dan `end_date` masih kosong (`null`):
- Setiap bulan, Scheduler otomatis menerbitkan tagihan bulanan berikutnya berdasarkan `due_day`.
- Jika penghuni memiliki kontrak berjangka (misal 3/6/12 bulan dengan `end_date` terisi), sistem menampilkan pengingat di dashboard Staff pada H-14 sebelum `end_date` agar Staff dapat mengonfirmasi perpanjangan (mengupdate `end_date` baru atau mengubah ke rolling bulanan) atau menjadwalkan check-out.

### 3.5 Alur Check-Out & Pengelolaan Deposit
1. Penghuni memberitahu rencana keluar, atau Staff memicu proses check-out pada kontrak `active`.
2. **Validasi Tunggakan:** Sistem memeriksa apakah ada invoice dengan status `unpaid`, `pending_payment`, atau `overdue` milik `lease_id` tersebut.
   - Jika masih ada tunggakan, sistem menampilkan peringatan total tunggakan. Tunggakan dapat dilunasi langsung atau dipotong dari deposit.
3. **Inspeksi Inventaris:** Staff memeriksa barang di kamar dan mengisi `check_out_inventory_snapshot`.
4. **Perhitungan Deposit:**
   - `deposit_paid`: Total uang jaminan yang sudah dibayarkan penghuni.
   - `deposit_deduction`: Total potongan (kerusakan inventaris + tunggakan yang dipotong dari deposit + biaya kebersihan jika ada).
   - `deposit_refunded = max(0, deposit_paid - deposit_deduction)`.
   - Jika `deposit_deduction > deposit_paid`, selisihnya diterbitkan sebagai invoice final bertipe `other` yang wajib dilunasi penghuni.
5. **Finalisasi:**
   - `leases.status` menjadi `'ended'`, `leases.end_date` diisi tanggal check-out aktual.
   - Semua invoice berulang masa depan yang belum jatuh tempo (jika ada) dibatalkan (`cancelled`).
   - `rooms.status` diubah ke `'available'` (jika kamar siap huni) atau `'maintenance'` (jika perlu perbaikan/pengecatan ulang).
