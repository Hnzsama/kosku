<?php

use App\Enums\InventoryCondition;
use App\Enums\LeaseStatus;
use App\Enums\RoomStatus;
use App\Enums\UserRole;
use App\Models\Lease;
use App\Models\Room;
use App\Models\RoomImage;
use App\Models\RoomInventory;
use App\Models\RoomType;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
});

test('owner and staff can view and filter rooms', function (): void {
    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $type = RoomType::factory()->create(['name' => 'Deluxe AC']);
    Room::factory()->create(['room_type_id' => $type->id, 'code' => 'B-201', 'floor' => 2, 'status' => RoomStatus::Available]);
    Room::factory()->create(['room_type_id' => $type->id, 'code' => 'A-101', 'floor' => 1, 'status' => RoomStatus::Occupied]);

    $this->actingAs($staff)
        ->get(route('admin.rooms.index', ['status' => 'available', 'floor' => '2']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/rooms/index')
            ->has('rooms.data', 1)
            ->where('rooms.data.0.code', 'B-201')
            ->where('stats.total', 2)
            ->where('stats.available', 1)
            ->where('stats.occupied', 1)
        );
});

test('owner can create and delete an unused room while staff cannot', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $type = RoomType::factory()->create(['name' => 'Standard Non-AC']);

    $this->actingAs($staff)
        ->post(route('admin.rooms.store'), [
            'room_type_id' => $type->id,
            'code' => 'A-109',
            'floor' => 1,
            'status' => RoomStatus::Available->value,
        ])
        ->assertForbidden();

    $this->actingAs($owner)
        ->post(route('admin.rooms.store'), [
            'room_type_id' => $type->id,
            'code' => 'A-109',
            'floor' => 1,
            'monthly_price' => 1_150_000,
            'status' => RoomStatus::Available->value,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $room = Room::query()->where('code', 'A-109')->firstOrFail();

    $this->actingAs($staff)
        ->delete(route('admin.rooms.destroy', $room))
        ->assertForbidden();

    $this->actingAs($owner)
        ->delete(route('admin.rooms.destroy', $room))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(Room::query()->find($room->id))->toBeNull();
});

test('cannot change room status manually while room has active lease', function (): void {
    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $room = Room::factory()->occupied()->create(['code' => 'B-205']);
    Lease::factory()->create([
        'room_id' => $room->id,
        'status' => LeaseStatus::Active,
        'created_by' => $staff->id,
    ]);

    $this->actingAs($staff)
        ->put(route('admin.rooms.update', $room), [
            'room_type_id' => $room->room_type_id,
            'code' => $room->code,
            'floor' => $room->floor,
            'status' => RoomStatus::Available->value,
        ])
        ->assertRedirect()
        ->assertSessionHas('error');

    expect($room->fresh()->status)->toBe(RoomStatus::Occupied);
});

test('staff and owner can manage room inventories', function (): void {
    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $room = Room::factory()->create(['code' => 'A-102']);

    $this->actingAs($staff)
        ->post(route('admin.rooms.inventories.store', $room), [
            'item_name' => 'Remote AC',
            'quantity' => 1,
            'condition' => InventoryCondition::Good->value,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $inventory = RoomInventory::query()->where('room_id', $room->id)->firstOrFail();

    $this->actingAs($staff)
        ->put(route('admin.rooms.inventories.update', [$room, $inventory]), [
            'item_name' => 'Remote AC',
            'quantity' => 1,
            'condition' => InventoryCondition::Damaged->value,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($inventory->fresh()->condition)->toBe(InventoryCondition::Damaged);

    $this->actingAs($staff)
        ->delete(route('admin.rooms.inventories.destroy', [$room, $inventory]))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(RoomInventory::query()->find($inventory->id))->toBeNull();
});

test('staff and owner can upload up to 10 standardized webp room images and delete them', function (): void {
    Storage::fake('public');

    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $room = Room::factory()->create(['code' => 'A-109']);

    $file1 = UploadedFile::fake()->image('kamar-1.jpg', 1600, 900);
    $file2 = UploadedFile::fake()->image('kamar-2.png', 800, 800);

    $this->actingAs($staff)
        ->post(route('admin.rooms.images.store', $room), [
            'images' => [$file1, $file2],
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $images = RoomImage::query()->where('room_id', $room->id)->get();
    expect($images)->toHaveCount(2);

    foreach ($images as $img) {
        expect($img->path)->toEndWith('.webp');
        Storage::disk('public')->assertExists($img->path);
        $info = getimagesizefromstring(Storage::disk('public')->get($img->path));
        expect($info[0])->toBe(1200);
        expect($info[1])->toBe(800);
    }

    $this->actingAs($staff)
        ->delete(route('admin.rooms.images.destroy', [$room, $images->first()]))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(RoomImage::query()->where('room_id', $room->id)->count())->toBe(1);
});
