<?php

use App\Enums\UserRole;
use App\Models\Expense;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
});

test('only owner can view and create staff accounts', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $this->actingAs($staff)
        ->get(route('admin.staff.index'))
        ->assertForbidden();

    $this->actingAs($owner)
        ->get(route('admin.staff.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/staff/index')
            ->where('stats.total', 1)
        );

    $this->actingAs($owner)
        ->post(route('admin.staff.store'), [
            'name' => 'Penjaga Malam',
            'email' => 'malam@kosku.id',
            'phone' => '081234567899',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'is_active' => true,
        ])
        ->assertRedirect();

    $created = User::query()->where('email', 'malam@kosku.id')->first();
    expect($created)->not->toBeNull();
    expect($created?->role)->toBe(UserRole::Staff);
    expect($created?->hasRole(UserRole::Staff->value))->toBeTrue();
});

test('owner can update toggle active and delete staff safely', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $staffWithoutHistory = User::factory()->staff()->create(['is_active' => true]);
    $staffWithoutHistory->assignRole(UserRole::Staff->value);

    $this->actingAs($owner)
        ->patch(route('admin.staff.update', $staffWithoutHistory), [
            'name' => 'Staff Diubah',
            'email' => $staffWithoutHistory->email,
            'phone' => '081200001111',
            'is_active' => true,
        ])
        ->assertRedirect();

    expect($staffWithoutHistory->fresh()?->name)->toBe('Staff Diubah');

    $this->actingAs($owner)
        ->post(route('admin.staff.toggle-active', $staffWithoutHistory))
        ->assertRedirect();

    expect($staffWithoutHistory->fresh()?->is_active)->toBeFalse();

    $this->actingAs($owner)
        ->delete(route('admin.staff.destroy', $staffWithoutHistory))
        ->assertRedirect();

    expect(User::query()->find($staffWithoutHistory->id))->toBeNull();

    $staffWithHistory = User::factory()->staff()->create();
    $staffWithHistory->assignRole(UserRole::Staff->value);
    Expense::factory()->create(['recorded_by' => $staffWithHistory->id]);

    $this->actingAs($owner)
        ->delete(route('admin.staff.destroy', $staffWithHistory))
        ->assertSessionHas('error');

    expect(User::query()->find($staffWithHistory->id))->not->toBeNull();
});
