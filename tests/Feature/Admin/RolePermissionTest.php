<?php

use App\Enums\UserRole;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
});

test('only owner can view and update role crud matrix permissions', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $this->actingAs($staff)
        ->get(route('admin.roles.index'))
        ->assertForbidden();

    $this->actingAs($owner)
        ->get(route('admin.roles.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/roles/index')
            ->has('roleStats', 3)
            ->has('modules', 10)
        );

    // Revoke rooms.view from Staff and grant room-types.view to Staff
    $this->actingAs($owner)
        ->put(route('admin.roles.update'), [
            'staff_permissions' => ['room-types.view'],
            'tenant_permissions' => ['invoices.view'],
        ])
        ->assertRedirect();

    $this->actingAs($staff->fresh())
        ->get(route('admin.rooms.index'))
        ->assertForbidden();

    $this->actingAs($staff->fresh())
        ->get(route('admin.room-types.index'))
        ->assertOk();
});
