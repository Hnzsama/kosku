# Arsitektur Sistem & Desain Database

**Dokumen Induk:** [PRD.md](file:///home/Akuma/projects/kosku/docs/PRD.md)  
**Tech Stack:** Laravel 13, PHP 8.5, Inertia.js v3, React 19, TypeScript, Tailwind CSS v4, Laravel Fortify, Laravel Wayfinder, Pest v5, MySQL 8 / PostgreSQL 16.

---

## 1. Diagram ERD (Entity Relationship Diagram)

```mermaid
erDiagram
    users ||--o| tenants : "has profile"
    users ||--o{ leases : "created_by"
    users ||--o{ payments : "recorded_by"
    users ||--o{ tickets : "assigned_to"
    users ||--o{ expenses : "recorded_by"
    users ||--o{ announcements : "created_by"

    room_types ||--o{ rooms : "categorizes"
    rooms ||--o{ room_inventories : "contains"
    rooms ||--o{ leases : "rented_via"
    rooms ||--o{ tickets : "has_issues"

    tenants ||--o{ leases : "holds"
    tenants ||--o{ invoices : "billed_to"
    tenants ||--o{ tickets : "submits"
    tenants ||--o{ notification_logs : "receives"

    leases ||--o{ invoices : "generates"
    invoices ||--o{ payments : "settled_by"
    invoices ||--o{ notification_logs : "reminded_via"
    tickets ||--o{ expenses : "incurs"
```

---

## 2. Daftar Tabel Inti & Relasinya

| Nama Tabel | Kolom Utama & Relasi | Keterangan |
| :--- | :--- | :--- |
| `users` | `id`, `name`, `email` (unique), `phone`, `role` (`owner`, `staff`, `tenant`), `password`, `is_active` | Autentikasi terpusat (Laravel Fortify). |
| `room_types` | `id`, `name`, `description`, `base_monthly_price`, `deposit_amount`, `facilities` (JSON) | Master tipe kamar & tarif dasar. |
| `rooms` | `id`, `room_type_id` (FK), `code` (unique), `floor`, `monthly_price` (nullable), `status` (`available`, `occupied`, `booked`, `maintenance`), `notes` | Unit fisik kamar (15–100 kamar). |
| `room_inventories` | `id`, `room_id` (FK), `item_name`, `quantity`, `condition` (`good`, `fair`, `damaged`), `notes` | Daftar aset barang per kamar. |
| `tenants` | `id`, `user_id` (FK unique), `nik`, `emergency_contact_name`, `emergency_contact_phone`, `occupation`, `id_card_path`, `notes` | Data identitas & kontak darurat penghuni. |
| `leases` | `id`, `room_id` (FK), `tenant_id` (FK), `status` (`booked`, `active`, `ended`, `cancelled`), `booking_date`, `check_in_date`, `due_day`, `end_date`, `monthly_rent`, `deposit_amount`, `deposit_paid`, `deposit_refunded`, `deposit_deduction`, `deposit_notes`, `prorate_first_month`, `check_in_inventory_snapshot` (JSON), `check_out_inventory_snapshot` (JSON), `created_by` (FK) | Kontrak sewa & riwayat hunian. |
| `invoices` | `id`, `invoice_number` (unique), `lease_id` (FK), `tenant_id` (FK), `type` (`booking_dp`, `monthly_rent`, `prorate_rent`, `deposit`, `penalty`, `other`), `period_month`, `amount`, `late_fee_amount`, `total_amount`, `paid_amount`, `due_date`, `status` (`unpaid`, `pending_payment`, `paid`, `overdue`, `cancelled`), `notes`, `paid_at` | Tagihan penghuni. |
| `payments` | `id`, `invoice_id` (FK), `order_id` (unique), `method` (`midtrans`, `cash`, `bank_transfer`), `amount`, `status` (`pending`, `settlement`, `failed`, `expired`, `cancelled`), `snap_token`, `snap_redirect_url`, `midtrans_transaction_id`, `midtrans_payment_type`, `raw_webhook_payload` (JSON), `recorded_by` (FK nullable), `paid_at`, `notes` | Catatan transaksi pembayaran online & manual. |
| `notification_logs` | `id`, `invoice_id` (FK nullable), `tenant_id` (FK), `channel` (`email`, `whatsapp`), `template_key`, `recipient`, `payload` (JSON), `status` (`queued`, `sent`, `failed`), `attempts`, `provider`, `provider_message_id`, `error_message`, `sent_at` | Audit log & status retry pengiriman notifikasi. |
| `tickets` | `id`, `ticket_number` (unique), `room_id` (FK), `tenant_id` (FK), `assigned_to` (FK nullable), `category`, `priority`, `title`, `description`, `attachment_paths` (JSON), `status` (`open`, `in_progress`, `resolved`, `closed`), `resolution_notes`, `resolved_at` | Tiket komplain & maintenance kamar. |
| `expenses` | `id`, `category`, `title`, `amount`, `expense_date`, `ticket_id` (FK nullable), `receipt_path`, `notes`, `recorded_by` (FK) | Pengeluaran operasional kos. |
| `announcements` | `id`, `title`, `body`, `target_audience` (`all`, `floor`, `specific_rooms`), `target_meta` (JSON nullable), `is_pinned`, `published_at`, `created_by` (FK) | Pengumuman untuk penghuni. |
| `settings` | `id`, `key` (unique), `value`, `group` (`general`, `billing`, `midtrans`, `notification`) | Konfigurasi dinamis aplikasi. |

---

## 3. Struktur Folder Laravel + React Inertia

Mengikuti konvensi `laravel/react-starter-kit` (Laravel 13 + Inertia v3 + Wayfinder):

```text
app/
├── Console/Commands/           # GenerateMonthlyInvoices, ApplyLateFees, SendPaymentReminders
├── Enums/                      # UserRole, RoomStatus, LeaseStatus, InvoiceStatus, PaymentStatus, TicketStatus
├── Http/
│   ├── Controllers/
│   │   ├── Admin/              # DashboardController, RoomController, LeaseController, InvoiceController, ExpenseController, TicketController, AnnouncementController, ReportController, SettingController
│   │   ├── Tenant/             # PortalController, TenantInvoiceController, TenantTicketController
│   │   └── Webhooks/           # MidtransWebhookController
│   ├── Middleware/             # EnsureUserHasRole
│   └── Requests/               # FormRequest validasi per modul
├── Jobs/                       # SendPaymentNotificationJob
├── Models/                     # Eloquent models sesuai 13 tabel inti
├── Policies/                   # Policy otorisasi per resource (Owner vs Staff vs Tenant)
└── Services/
    ├── Billing/                # InvoiceGeneratorService, ProrateCalculator, MidtransService
    ├── Leases/                 # CheckInService, CheckOutService
    └── Notifications/          # Contracts, Channels, Drivers (Fonnte/Wablas/WaCloud), WhatsAppManager

resources/js/
├── actions/                    # Generated otomatis oleh Laravel Wayfinder
├── routes/                     # Generated otomatis oleh Laravel Wayfinder
├── components/                 # Komponen UI reusable (StatusBadge, MoneyInput, DataTable, MidtransPayButton)
├── layouts/                    # AdminLayout (Owner & Staff), TenantLayout (Portal Penghuni)
└── pages/
    ├── admin/                  # Halaman Admin & Staff
    └── tenant/                 # Halaman Portal Penghuni
```

---

## 4. Daftar Halaman Utama (Inertia Pages)

### 4.1 Admin & Staff Panel (`resources/js/pages/admin/`)
1. `dashboard.tsx`: Ringkasan okupansi, tagihan jatuh tempo/menunggak, kontrak segera berakhir, tiket terbuka.
2. `rooms/index.tsx` & `rooms/show.tsx`: Grid/tabel kamar dengan filter lantai & status, manajemen tipe kamar, serta tab inventaris kamar.
3. `tenants/index.tsx` & `tenants/show.tsx`: Direktori penghuni, detail profil, kontak darurat, pratinjau KTP aman, dan riwayat kontrak.
4. `leases/index.tsx` & `leases/create.tsx`: Daftar kontrak, alur form Booking/DP, wizard Check-in (snapshot inventaris + prorata), dan proses Check-out + hitung deposit.
5. `invoices/index.tsx` & `invoices/show.tsx`: Daftar tagihan, filter status/periode, detail pembayaran, modal **Catat Pembayaran Manual**, dan cetak kwitansi.
6. `tickets/index.tsx` & `tickets/show.tsx`: Manajemen tiket komplain, assign teknisi/staff, ubah status, dan tombol buat pengeluaran terkait.
7. `expenses/index.tsx`: Daftar & form input pengeluaran operasional + upload nota.
8. `announcements/index.tsx`: CRUD pengumuman kos & opsi broadcast.
9. `reports/cash-flow.tsx`: Laporan arus kas bulanan/tahunan (khusus `owner`) + ekspor CSV.
10. `notifications/logs.tsx`: Daftar `notification_logs` beserta tombol retry manual.
11. `settings/index.tsx`: Konfigurasi profil kos, aturan denda, Midtrans keys, driver WhatsApp & template pesan (khusus `owner`).

### 4.2 Portal Penghuni (`resources/js/pages/tenant/`)
1. `dashboard.tsx`: Info kamar & kontrak aktif, ringkasan tagihan belum lunas, pengumuman terbaru/pinned.
2. `invoices/index.tsx` & `invoices/show.tsx`: Riwayat tagihan, tombol **Bayar Sekarang** (Midtrans Snap Popup), dan unduh/cetak kwitansi lunas.
3. `tickets/index.tsx` & `tickets/create.tsx`: Daftar komplain pribadi & form lapor kerusakan kamar dengan upload foto.

---

## 5. Urutan Milestone Pengerjaan

1. **Milestone 1 — Fondasi, Auth & RBAC:** Setup database migrations untuk seluruh 13 tabel inti, Enums, Models, Policies, Middleware `role` (`owner`, `staff`, `tenant`), serta layout dasar `AdminLayout` dan `TenantLayout`.
2. **Milestone 2 — Manajemen Kamar, Penghuni & Siklus Kontrak:** CRUD `room_types`, `rooms`, `room_inventories`, `tenants`, serta alur Booking/DP, Check-in (dengan snapshot inventaris & prorata), dan Check-out (perhitungan deposit).
3. **Milestone 3 — Billing & Integrasi Midtrans:** Service generate tagihan bulanan (Scheduler), denda keterlambatan, catat pembayaran tunai/manual, integrasi Midtrans Snap token, endpoint webhook dengan verifikasi `signature_key`, dan test idempotency/edge cases.
4. **Milestone 4 — Notifikasi Pembayaran (SMTP & WhatsApp):** Implementasi `NotificationChannelInterface`, `WhatsAppManager` (Fonnte/Wablas/WA Cloud/Log), template variabel, Scheduler H-3/Hari H/H+3, `SendPaymentNotificationJob` dengan retry, dan halaman `notification_logs`.
5. **Milestone 5 — Operasional & Portal Penghuni:** Fitur `tickets`, `expenses`, `announcements`, serta seluruh halaman Portal Penghuni (`tenant/*`).
6. **Milestone 6 — Laporan Arus Kas, Polish & Testing:** Dashboard okupansi, laporan arus kas `owner`, ekspor CSV, serta cakupan Feature Test (Pest) untuk alur kritikal (check-in/out, billing, webhook Midtrans, dan queue notifikasi).
