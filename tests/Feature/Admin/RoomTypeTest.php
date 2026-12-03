<?php

use App\Enums\UserRole;
use App\Models\Room;
use App\Models\RoomType;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
});

test('owner can list, search, and filter room types', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $withRoom = RoomType::factory()->create(['name' => 'VIP Balkon']);
    Room::factory()->create(['room_type_id' => $withRoom->id, 'code' => 'V-101']);
    RoomType::factory()->create(['name' => 'Standard Kipas']);

    $this->actingAs($owner)
        ->get(route('admin.room-types.index', ['search' => 'VIP']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/room-types/index')
            ->has('roomTypes.data', 1)
            ->where('roomTypes.data.0.name', 'VIP Balkon')
        );

    $this->actingAs($owner)
        ->get(route('admin.room-types.index', ['room_filter' => 'empty']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('roomTypes.data', 1)
            ->where('roomTypes.data.0.name', 'Standard Kipas')
        );
});

test('owner can create and update a room type', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $this->actingAs($owner)
        ->post(route('admin.room-types.store'), [
            'name' => 'Executive Studio',
            'description' => 'Kamar luas dengan pantry mini.',
            'base_monthly_price' => 2_500_000,
            'deposit_amount' => 1_000_000,
            'facilities' => ['AC', 'Wi-Fi', 'Smart TV'],
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $roomType = RoomType::query()->where('name', 'Executive Studio')->firstOrFail();

    $this->actingAs($owner)
        ->put(route('admin.room-types.update', $roomType), [
            'name' => 'Executive Studio Plus',
            'description' => 'Updated description',
            'base_monthly_price' => 2_750_000,
            'deposit_amount' => 1_250_000,
            'facilities' => ['AC', 'Wi-Fi'],
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($roomType->fresh())
        ->name->toBe('Executive Studio Plus')
        ->base_monthly_price->toBe(2_750_000)
        ->facilities->toBe(['AC', 'Wi-Fi']);
});

test('owner cannot delete room type that has rooms, but can delete empty room type', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $occupiedType = RoomType::factory()->create(['name' => 'Deluxe AC']);
    Room::factory()->create(['room_type_id' => $occupiedType->id, 'code' => 'D-101']);

    $this->actingAs($owner)
        ->delete(route('admin.room-types.destroy', $occupiedType))
        ->assertRedirect()
        ->assertSessionHas('error');

    expect(RoomType::query()->find($occupiedType->id))->not->toBeNull();

    $emptyType = RoomType::factory()->create(['name' => 'Ekonomi']);

    $this->actingAs($owner)
        ->delete(route('admin.room-types.destroy', $emptyType))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(RoomType::query()->find($emptyType->id))->toBeNull();
});

test('staff and tenant cannot mutate room types', function (): void {
    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $roomType = RoomType::factory()->create(['name' => 'Standard Non-AC']);

    $this->actingAs($staff)
        ->post(route('admin.room-types.store'), [
            'name' => 'Blocked',
            'base_monthly_price' => 1_000_000,
            'deposit_amount' => 500_000,
        ])
        ->assertForbidden();

    $this->actingAs($staff)
        ->delete(route('admin.room-types.destroy', $roomType))
        ->assertForbidden();
});
