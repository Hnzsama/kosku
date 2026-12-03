<?php

use App\Enums\UserRole;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Database\Seeders\SettingSeeder;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
    $this->seed(SettingSeeder::class);
});

test('only owner can view and update kos settings', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $this->actingAs($staff)
        ->get(route('admin.settings.index'))
        ->assertForbidden();

    $this->actingAs($owner)
        ->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/settings/index')
            ->where('settings.kos_name', 'KosKu Residence')
        );

    $this->actingAs($owner)
        ->put(route('admin.settings.update'), [
            'kos_name' => 'KosKu Premium',
            'kos_address' => 'Jl. Merdeka No. 99',
            'kos_phone' => '081299998888',
            'kos_cp_name' => 'Ibu Sari',
            'kos_cp_phone' => '081233334444',
            'late_fee_enabled' => true,
            'late_fee_type' => 'fixed_per_day',
            'late_fee_amount' => 25000,
            'late_fee_grace_days' => 5,
            'template_reminder_h_minus_3' => 'Reminder H-3',
            'template_reminder_due_date' => 'Reminder Hari H',
            'template_reminder_h_plus_3' => 'Reminder H+3',
        ])
        ->assertRedirect();

    expect(Setting::getValue('kos_name'))->toBe('KosKu Premium');
    expect(Setting::getValue('late_fee_enabled'))->toBe('true');
    expect(Setting::getValue('late_fee_amount'))->toBe('25000');

    $this->actingAs($owner)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('name', 'KosKu Premium')
        );
});
