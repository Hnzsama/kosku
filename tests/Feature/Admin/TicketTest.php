<?php

use App\Enums\LeaseStatus;
use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Enums\UserRole;
use App\Models\Lease;
use App\Models\Ticket;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
});

test('staff can create ticket with attachments and update resolution status', function (): void {
    Storage::fake('local');

    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $lease = Lease::factory()->create([
        'status' => LeaseStatus::Active,
        'created_by' => $staff->id,
    ]);

    $this->actingAs($staff)
        ->post(route('admin.tickets.store'), [
            'lease_id' => $lease->id,
            'category' => TicketCategory::Ac->value,
            'priority' => TicketPriority::High->value,
            'title' => 'AC bocor',
            'description' => 'Air menetes dari indoor AC.',
            'attachments' => [UploadedFile::fake()->image('ac.jpg')],
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $ticket = Ticket::query()->where('title', 'AC bocor')->firstOrFail();
    expect($ticket->attachment_paths)->toHaveCount(1);
    Storage::disk('local')->assertExists($ticket->attachment_paths[0]);

    $this->actingAs($staff)
        ->get(route('admin.tickets.attachment', [$ticket, 0]))
        ->assertOk();

    $this->actingAs($staff)
        ->put(route('admin.tickets.update', $ticket), [
            'status' => TicketStatus::Resolved->value,
            'priority' => TicketPriority::High->value,
            'assigned_to' => $staff->id,
            'resolution_notes' => 'Saluran pembuangan AC sudah dibersihkan.',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($ticket->fresh())
        ->status->toBe(TicketStatus::Resolved)
        ->assigned_to->toBe($staff->id)
        ->resolved_at->not->toBeNull();
});

test('only owner can delete tickets', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $ticket = Ticket::factory()->create();

    $this->actingAs($staff)
        ->delete(route('admin.tickets.destroy', $ticket))
        ->assertForbidden();

    $this->actingAs($owner)
        ->delete(route('admin.tickets.destroy', $ticket))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(Ticket::query()->find($ticket->id))->toBeNull();
});
