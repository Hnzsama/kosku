<?php

use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use App\Enums\LeaseStatus;
use App\Enums\RoomStatus;
use App\Enums\UserRole;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\Room;
use App\Models\RoomInventory;
use App\Models\RoomType;
use App\Models\Tenant;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
});

test('staff can create a booking and then cancel it', function (): void {
    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $roomType = RoomType::factory()->create(['base_monthly_price' => 1_500_000, 'deposit_amount' => 500_000]);
    $room = Room::factory()->create(['room_type_id' => $roomType->id, 'status' => RoomStatus::Available]);
    $tenant = Tenant::factory()->create();

    $this->actingAs($staff)
        ->post(route('admin.leases.booking'), [
            'room_id' => $room->id,
            'tenant_id' => $tenant->id,
            'booking_date' => '2026-12-03',
            'check_in_date' => '2026-12-05',
            'due_day' => 5,
            'monthly_rent' => 1_500_000,
            'deposit_amount' => 500_000,
            'dp_amount' => 300_000,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $lease = Lease::query()->where('room_id', $room->id)->firstOrFail();
    expect($lease->status)->toBe(LeaseStatus::Booked);
    expect($room->fresh()->status)->toBe(RoomStatus::Booked);
    expect(Invoice::query()->where('lease_id', $lease->id)->where('type', InvoiceType::BookingDp)->exists())->toBeTrue();

    $this->actingAs($staff)
        ->post(route('admin.leases.cancel', $lease))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($lease->fresh()->status)->toBe(LeaseStatus::Cancelled);
    expect($room->fresh()->status)->toBe(RoomStatus::Available);
    expect(Invoice::query()->where('lease_id', $lease->id)->first()->status)->toBe(InvoiceStatus::Cancelled);
});

test('walk-in check-in creates active lease, inventory snapshot, prorate rent and deposit invoice', function (): void {
    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $room = Room::factory()->create(['status' => RoomStatus::Available]);
    RoomInventory::factory()->create(['room_id' => $room->id, 'item_name' => 'Kasur Queen', 'quantity' => 1]);
    $tenant = Tenant::factory()->create();

    $this->actingAs($staff)
        ->post(route('admin.leases.check-in'), [
            'room_id' => $room->id,
            'tenant_id' => $tenant->id,
            'check_in_date' => '2026-12-16',
            'due_day' => 1,
            'monthly_rent' => 1_500_000,
            'deposit_amount' => 500_000,
            'prorate_first_month' => true,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $lease = Lease::query()->where('room_id', $room->id)->firstOrFail();

    expect($lease->status)->toBe(LeaseStatus::Active);
    expect($lease->check_in_inventory_snapshot)->toHaveCount(1);
    expect($room->fresh()->status)->toBe(RoomStatus::Occupied);
    expect(Invoice::query()->where('lease_id', $lease->id)->where('type', InvoiceType::ProrateRent)->exists())->toBeTrue();
    expect(Invoice::query()->where('lease_id', $lease->id)->where('type', InvoiceType::Deposit)->exists())->toBeTrue();
});

test('check-out calculates deposit refund and updates room status', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $room = Room::factory()->occupied()->create();
    $lease = Lease::factory()->create([
        'room_id' => $room->id,
        'status' => LeaseStatus::Active,
        'deposit_amount' => 500_000,
        'deposit_paid' => 500_000,
        'created_by' => $owner->id,
    ]);

    $this->actingAs($owner)
        ->post(route('admin.leases.check-out', $lease), [
            'end_date' => '2026-12-30',
            'deposit_deduction' => 150_000,
            'deposit_notes' => 'Ganti kunci kamar',
            'room_status_after' => RoomStatus::Maintenance->value,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($lease->fresh())
        ->status->toBe(LeaseStatus::Ended)
        ->deposit_deduction->toBe(150_000)
        ->deposit_refunded->toBe(350_000);

    expect($room->fresh()->status)->toBe(RoomStatus::Maintenance);
});
