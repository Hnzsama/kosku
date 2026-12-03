<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionController extends Controller
{
    public function index(): Response
    {
        $ownerRole = Role::query()->where('name', UserRole::Owner->value)->first();
        $staffRole = Role::query()->where('name', UserRole::Staff->value)->first();
        $tenantRole = Role::query()->where('name', UserRole::Tenant->value)->first();

        $staffPerms = $staffRole
            ? array_values(array_map('strval', $staffRole->permissions()->pluck('name')->all()))
            : [];
        $tenantPerms = $tenantRole
            ? array_values(array_map('strval', $tenantRole->permissions()->pluck('name')->all()))
            : [];

        $roleStats = [
            [
                'role' => UserRole::Owner->value,
                'label' => 'Owner (Pemilik Kos)',
                'description' => 'Akses penuh seluruh operasional, keuangan, pengaturan, dan manajemen staff (terkunci penuh).',
                'users_count' => User::query()->where('role', UserRole::Owner)->count(),
                'permissions_count' => $ownerRole?->permissions()->count() ?? 0,
            ],
            [
                'role' => UserRole::Staff->value,
                'label' => 'Staff (Penjaga Kos)',
                'description' => 'Akses operasional harian. Jika izin Read (R) dimatikan, menu otomatis hilang dari sidebar Staff.',
                'users_count' => User::query()->where('role', UserRole::Staff)->count(),
                'permissions_count' => count($staffPerms),
            ],
            [
                'role' => UserRole::Tenant->value,
                'label' => 'Penghuni (Tenant)',
                'description' => 'Portal mandiri penghuni. Jika izin Read (R) dimatikan, menu otomatis hilang dari sidebar Penghuni.',
                'users_count' => User::query()->where('role', UserRole::Tenant)->count(),
                'permissions_count' => count($tenantPerms),
            ],
        ];

        $modules = $this->buildModules($staffPerms, $tenantPerms);

        return Inertia::render('admin/roles/index', [
            'roleStats' => $roleStats,
            'modules' => $modules,
            'staffPermissions' => $staffPerms,
            'tenantPermissions' => $tenantPerms,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $allValidPermissions = Permission::query()->pluck('name')->all();

        $validated = $request->validate([
            'staff_permissions' => ['present', 'array'],
            'staff_permissions.*' => ['string', 'in:'.implode(',', $allValidPermissions)],
            'tenant_permissions' => ['present', 'array'],
            'tenant_permissions.*' => ['string', 'in:'.implode(',', $allValidPermissions)],
        ]);

        // Protect Owner-only administration permissions from being accidentally assigned
        $ownerOnly = ['settings.manage', 'staff.manage'];

        $staffPermissions = array_values(array_diff(
            $validated['staff_permissions'],
            $ownerOnly,
        ));
        $tenantPermissions = array_values(array_intersect(
            $validated['tenant_permissions'],
            ['invoices.view', 'tickets.view', 'tickets.create', 'announcements.view'],
        ));

        $staffRole = Role::findByName(UserRole::Staff->value, 'web');
        $staffRole->syncPermissions($staffPermissions);

        $tenantRole = Role::findByName(UserRole::Tenant->value, 'web');
        $tenantRole->syncPermissions($tenantPermissions);

        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        return back()->with('success', 'Batasan hak akses role berhasil diperbarui.');
    }

    /**
     * @param  list<string>  $staffPerms
     * @param  list<string>  $tenantPerms
     * @return list<array<string, mixed>>
     */
    private function buildModules(array $staffPerms, array $tenantPerms): array
    {
        $has = static fn (array $perms, ?string $perm): bool => $perm !== null && in_array($perm, $perms, true);

        $definitions = [
            [
                'key' => 'room-types',
                'group' => 'Kamar & Penghuni',
                'name' => 'Tipe Kamar',
                'perms' => ['create' => 'room-types.create', 'read' => 'room-types.view', 'update' => 'room-types.update', 'delete' => 'room-types.delete'],
                'tenant_editable' => [],
                'note' => 'Kelola tipe kamar & harga dasar. Default khusus Owner.',
            ],
            [
                'key' => 'rooms',
                'group' => 'Kamar & Penghuni',
                'name' => 'Unit Kamar & Inventaris',
                'perms' => ['create' => 'rooms.create', 'read' => 'rooms.view', 'update' => 'rooms.update', 'delete' => 'rooms.delete'],
                'tenant_editable' => [],
                'note' => 'Staff default bisa lihat & ubah status/inventaris (tanpa tambah/hapus unit).',
            ],
            [
                'key' => 'tenants',
                'group' => 'Kamar & Penghuni',
                'name' => 'Penghuni',
                'perms' => ['create' => 'tenants.create', 'read' => 'tenants.view', 'update' => 'tenants.update', 'delete' => 'tenants.delete'],
                'tenant_editable' => [],
                'note' => 'Staff default bisa tambah & edit penghuni (tanpa hapus permanen).',
            ],
            [
                'key' => 'leases',
                'group' => 'Kamar & Penghuni',
                'name' => 'Kontrak & Sewa',
                'perms' => ['create' => 'leases.create', 'read' => 'leases.view', 'update' => 'leases.update', 'delete' => 'leases.delete'],
                'tenant_editable' => [],
                'note' => 'Booking, check-in, check-out, & batal booking.',
            ],
            [
                'key' => 'invoices',
                'group' => 'Keuangan & Operasional',
                'name' => 'Tagihan & Bayar',
                'perms' => ['create' => 'invoices.create', 'read' => 'invoices.view', 'update' => 'invoices.update', 'delete' => 'invoices.delete'],
                'tenant_editable' => ['read' => 'invoices.view'],
                'note' => 'C=Buat tagihan, R=Lihat, U=Catat bayar tunai, D=Batalkan tagihan.',
            ],
            [
                'key' => 'expenses',
                'group' => 'Keuangan & Operasional',
                'name' => 'Pengeluaran',
                'perms' => ['create' => 'expenses.create', 'read' => 'expenses.view', 'update' => 'expenses.update', 'delete' => 'expenses.delete'],
                'tenant_editable' => [],
                'note' => 'Untuk Staff, edit/hapus dibatasi hanya catatan miliknya dalam 24 jam.',
            ],
            [
                'key' => 'tickets',
                'group' => 'Keuangan & Operasional',
                'name' => 'Tiket Komplain',
                'perms' => ['create' => 'tickets.create', 'read' => 'tickets.view', 'update' => 'tickets.update', 'delete' => 'tickets.delete'],
                'tenant_editable' => ['create' => 'tickets.create', 'read' => 'tickets.view'],
                'note' => 'Staff kelola komplain; Penghuni bisa buat & pantau tiket sendiri.',
            ],
            [
                'key' => 'announcements',
                'group' => 'Keuangan & Operasional',
                'name' => 'Pengumuman',
                'perms' => ['create' => 'announcements.create', 'read' => 'announcements.view', 'update' => 'announcements.update', 'delete' => 'announcements.delete'],
                'tenant_editable' => ['read' => 'announcements.view'],
                'note' => 'Info operasional & pengumuman untuk penghuni.',
            ],
            [
                'key' => 'notifications',
                'group' => 'Keuangan & Operasional',
                'name' => 'Log Notifikasi',
                'perms' => ['create' => null, 'read' => 'notifications.view', 'update' => 'notifications.retry', 'delete' => null],
                'tenant_editable' => [],
                'note' => 'R=Lihat log pengiriman, U=Antrekan ulang notifikasi gagal.',
            ],
            [
                'key' => 'reports',
                'group' => 'Administrasi Owner',
                'name' => 'Laporan Arus Kas',
                'perms' => ['create' => null, 'read' => 'reports.cash-flow', 'update' => null, 'delete' => null],
                'tenant_editable' => [],
                'note' => 'Rekap arus kas bersih & ekspor CSV. Default khusus Owner.',
            ],
        ];

        $modules = [];
        foreach ($definitions as $def) {
            $perms = $def['perms'];
            $tenantEditable = $def['tenant_editable'];

            $staffCreate = $has($staffPerms, $perms['create']);
            $staffRead = in_array($perms['read'], $staffPerms, true);
            $staffUpdate = $has($staffPerms, $perms['update']);
            $staffDelete = $has($staffPerms, $perms['delete']);

            $staffScope = match (true) {
                ! $staffRead => 'owner_only',
                $staffCreate && $staffUpdate && $staffDelete => 'full',
                ! $staffCreate && ! $staffUpdate && ! $staffDelete => 'read_only',
                default => 'limited',
            };

            $modules[] = [
                'key' => $def['key'],
                'group' => $def['group'],
                'name' => $def['name'],
                'note' => $def['note'],
                'staff_scope' => $staffScope,
                'perms' => $perms,
                'tenant_editable' => $tenantEditable,
                'owner' => [
                    'create' => $perms['create'] !== null,
                    'read' => true,
                    'update' => $perms['update'] !== null,
                    'delete' => $perms['delete'] !== null,
                ],
                'staff' => [
                    'create' => $staffCreate,
                    'read' => $staffRead,
                    'update' => $staffUpdate,
                    'delete' => $staffDelete,
                ],
                'tenant' => [
                    'create' => $has($tenantPerms, $tenantEditable['create'] ?? null),
                    'read' => $has($tenantPerms, $tenantEditable['read'] ?? null),
                    'update' => false,
                    'delete' => false,
                ],
            ];
        }

        return $modules;
    }
}
