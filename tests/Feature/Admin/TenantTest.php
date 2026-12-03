<?php

use App\Enums\LeaseStatus;
use App\Enums\UserRole;
use App\Models\Lease;
use App\Models\Tenant;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
});

test('owner and staff can list and search tenants', function (): void {
    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $userA = User::factory()->tenant()->create(['name' => 'Budi Santoso']);
    Tenant::factory()->create(['user_id' => $userA->id, 'occupation' => 'Karyawan']);

    $userB = User::factory()->tenant()->create(['name' => 'Siti Aminah']);
    Tenant::factory()->create(['user_id' => $userB->id, 'occupation' => 'Mahasiswa']);

    $this->actingAs($staff)
        ->get(route('admin.tenants.index', ['search' => 'Budi']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/tenants/index')
            ->has('tenants.data', 1)
            ->where('tenants.data.0.user.name', 'Budi Santoso')
        );
});

test('staff can create and update a tenant with private id card upload', function (): void {
    Storage::fake('local');

    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $this->actingAs($staff)
        ->post(route('admin.tenants.store'), [
            'name' => 'Andi Wijaya',
            'email' => 'andi@example.com',
            'phone' => '081234567899',
            'nik' => '3174123456789001',
            'occupation' => 'Karyawan',
            'id_card' => UploadedFile::fake()->image('ktp.jpg'),
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $tenant = Tenant::query()->where('nik', '3174123456789001')->firstOrFail();

    expect($tenant->id_card_path)->not->toBeNull();
    Storage::disk('local')->assertExists($tenant->id_card_path);

    $this->actingAs($staff)
        ->get(route('admin.tenants.id-card', $tenant))
        ->assertOk();

    $otherTenantUser = User::factory()->tenant()->create();
    $otherTenantUser->assignRole(UserRole::Tenant->value);

    $this->actingAs($otherTenantUser)
        ->get(route('admin.tenants.id-card', $tenant))
        ->assertForbidden();
});

test('owner cannot delete tenant with lease history but can delete unused tenant', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $tenantWithLease = Tenant::factory()->create();
    Lease::factory()->create([
        'tenant_id' => $tenantWithLease->id,
        'status' => LeaseStatus::Active,
        'created_by' => $owner->id,
    ]);

    $this->actingAs($owner)
        ->delete(route('admin.tenants.destroy', $tenantWithLease))
        ->assertRedirect()
        ->assertSessionHas('error');

    expect(Tenant::query()->find($tenantWithLease->id))->not->toBeNull();

    $unusedTenant = Tenant::factory()->create();
    $unusedUserId = $unusedTenant->user_id;

    $this->actingAs($owner)
        ->delete(route('admin.tenants.destroy', $unusedTenant))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(Tenant::query()->find($unusedTenant->id))->toBeNull();
    expect(User::query()->find($unusedUserId))->toBeNull();
});
