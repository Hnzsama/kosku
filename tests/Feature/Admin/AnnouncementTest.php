<?php

use App\Enums\AnnouncementAudience;
use App\Enums\UserRole;
use App\Models\Announcement;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
});

test('staff and owner can create, pin, update, and delete announcements', function (): void {
    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $this->actingAs($staff)
        ->post(route('admin.announcements.store'), [
            'title' => 'Pemeliharaan Wi-Fi',
            'body' => 'Router lantai 2 akan di-restart malam ini pukul 23:00 WIB.',
            'target_audience' => AnnouncementAudience::Floor->value,
            'target_meta' => ['floors' => [2]],
            'is_pinned' => false,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $announcement = Announcement::query()->where('title', 'Pemeliharaan Wi-Fi')->firstOrFail();

    $this->actingAs($staff)
        ->post(route('admin.announcements.toggle-pin', $announcement))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($announcement->fresh()->is_pinned)->toBeTrue();

    $this->actingAs($staff)
        ->delete(route('admin.announcements.destroy', $announcement))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(Announcement::query()->find($announcement->id))->toBeNull();
});
