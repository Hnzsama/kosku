<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RoleAndPermissionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $permissions = [
            'room-types.view',
            'room-types.create',
            'room-types.update',
            'room-types.delete',
            'rooms.view',
            'rooms.create',
            'rooms.update',
            'rooms.delete',
            'tenants.view',
            'tenants.create',
            'tenants.update',
            'tenants.delete',
            'leases.view',
            'leases.create',
            'leases.update',
            'leases.delete',
            'invoices.view',
            'invoices.create',
            'invoices.update',
            'invoices.delete',
            'expenses.view',
            'expenses.create',
            'expenses.update',
            'expenses.delete',
            'tickets.view',
            'tickets.create',
            'tickets.update',
            'tickets.delete',
            'announcements.view',
            'announcements.create',
            'announcements.update',
            'announcements.delete',
            'notifications.view',
            'notifications.retry',
            'reports.cash-flow',
            'settings.manage',
            'staff.manage',
        ];

        foreach ($permissions as $permission) {
            Permission::query()->firstOrCreate([
                'name' => $permission,
                'guard_name' => 'web',
            ]);
        }

        $ownerRole = Role::query()->firstOrCreate([
            'name' => UserRole::Owner->value,
            'guard_name' => 'web',
        ]);
        $ownerRole->syncPermissions($permissions);

        $staffRole = Role::query()->firstOrCreate([
            'name' => UserRole::Staff->value,
            'guard_name' => 'web',
        ]);
        $staffRole->syncPermissions([
            'rooms.view',
            'rooms.update',
            'tenants.view',
            'tenants.create',
            'tenants.update',
            'leases.view',
            'leases.create',
            'leases.update',
            'invoices.view',
            'invoices.create',
            'invoices.update',
            'expenses.view',
            'expenses.create',
            'expenses.update',
            'expenses.delete',
            'tickets.view',
            'tickets.create',
            'tickets.update',
            'announcements.view',
            'announcements.create',
            'announcements.update',
            'announcements.delete',
            'notifications.view',
        ]);

        $tenantRole = Role::query()->firstOrCreate([
            'name' => UserRole::Tenant->value,
            'guard_name' => 'web',
        ]);
        $tenantRole->syncPermissions([
            'invoices.view',
            'tickets.view',
            'tickets.create',
            'announcements.view',
        ]);
    }
}
