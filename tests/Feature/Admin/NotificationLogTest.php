<?php

use App\Enums\NotificationStatus;
use App\Enums\UserRole;
use App\Models\NotificationLog;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
});

test('staff and owner can view notification logs', function (): void {
    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    NotificationLog::factory()->create(['recipient' => 'budi@example.com']);

    $this->actingAs($staff)
        ->get(route('admin.notifications.index', ['search' => 'budi']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/notifications/logs')
            ->has('logs.data', 1)
        );
});

test('only owner can retry failed notification log', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $failedLog = NotificationLog::factory()->create([
        'status' => NotificationStatus::Failed,
        'error_message' => 'SMTP timeout',
    ]);

    $this->actingAs($staff)
        ->post(route('admin.notifications.retry', $failedLog))
        ->assertForbidden();

    $this->actingAs($owner)
        ->post(route('admin.notifications.retry', $failedLog))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($failedLog->fresh())
        ->status->toBe(NotificationStatus::Queued)
        ->error_message->toBeNull();
});
