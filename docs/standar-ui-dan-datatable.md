# Standar UI, Komponen shadcn & DataTable

Dokumen ini menjadi aturan standar frontend di seluruh modul **KosKu** agar konsisten antara halaman Admin/Staff dan Portal Penghuni.

---

## 1. Aturan Komponen UI (shadcn/ui First)
- **Prioritaskan komponen shadcn/ui** yang ada di `resources/js/components/ui/`:
  - Gunakan `Input`, `Textarea`, `Select`, `Checkbox`, `Button`, `Dialog`, `DropdownMenu`, `Badge`, `Card`, `Table`, `Alert`, `Tooltip`.
  - **Dilarang** menggunakan elemen HTML native (`<select>`, `<textarea>`, `<table>`, `window.confirm()`, `window.alert()`) jika padanan shadcn/ui atau komponen KosKu (`ConfirmDialog`, `DataTable`) sudah tersedia.
- Gunakan komponen bersama di `resources/js/components/kosku/`:
  - `DataTable`: tabel standar berbasis `@tanstack/react-table`
  - `StatusBadge`: badge status berbahasa Indonesia
  - `ConfirmDialog`: konfirmasi aksi destruktif / krusial
  - `EmptyState`: tampilan kosong standar
  - `FlashToast`: notifikasi otomatis dari Laravel session flash (`success` / `error`)

---

## 2. Standar DataTable (`@tanstack/react-table`)
Setiap tampilan tabular wajib menggunakan `<DataTable />` ([data-table.tsx](file:///home/Akuma/projects/kosku/resources/js/components/kosku/data-table.tsx)) dengan ketentuan:
1. **Server-Side Search dengan Debounce:** Pencarian wajib dikirim ke backend (query param `search`) melalui hook `useDebouncedValue` (default `350ms`), bukan filter array di client.
2. **Server-Side Pagination & Sorting:** Pagination (`page`, `per_page`) dan sorting (`sort`, `direction`) diproses oleh Laravel `paginate()` dengan `withQueryString()`.
3. **Proper Filter:** Filter tambahan (misal status kamar, lantai, status invoice) dipasang di `filtersSlot` menggunakan komponen shadcn `Select`, dan setiap perubahan filter me-reset `page` ke `1`.
4. **Tidak Dipaksakan untuk Semua Halaman:** Gunakan `DataTable` hanya untuk data tabular/koleksi terstruktur (seperti Tipe Kamar, Penghuni, Kontrak, Tagihan, Pengeluaran, Log Notifikasi). Halaman ringkasan/KPI tetap menggunakan `Card` grid (Dashboard, Laporan), dan modul tertentu (seperti Unit Kamar) boleh menyediakan tampilan Grid/Card status kamar selain tabel.

---

## 3. Struktur Modular Folder Halaman (`resources/js/pages/...`)
Setiap modul halaman tidak boleh ditumpuk di satu file `index.tsx` raksasa. Pecah per folder fitur menjadi:
```text
resources/js/pages/admin/<modul>/
├── index.tsx               # Orchestrator halaman, state modal/sheet, query handler, dan layout
├── types.ts                # Tipe TypeScript, helper domain, dan konstanta halaman
└── components/             # Subkomponen terfokus (columns, form-sheet, detail-sheet, grid, dll.)
```
