<?php

namespace App\Models;

use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use Database\Factories\TicketFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $ticket_number
 * @property int $room_id
 * @property int $tenant_id
 * @property int|null $assigned_to
 * @property TicketCategory $category
 * @property TicketPriority $priority
 * @property string $title
 * @property string $description
 * @property array<int, string>|null $attachment_paths
 * @property TicketStatus $status
 * @property string|null $resolution_notes
 * @property Carbon|null $resolved_at
 */
#[Fillable([
    'ticket_number',
    'room_id',
    'tenant_id',
    'assigned_to',
    'category',
    'priority',
    'title',
    'description',
    'attachment_paths',
    'status',
    'resolution_notes',
    'resolved_at',
])]
class Ticket extends Model
{
    /** @use HasFactory<TicketFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'category' => TicketCategory::class,
            'priority' => TicketPriority::class,
            'attachment_paths' => 'array',
            'status' => TicketStatus::class,
            'resolved_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Room, $this> */
    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    /** @return BelongsTo<Tenant, $this> */
    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    /** @return BelongsTo<User, $this> */
    public function assignedTo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    /** @return HasMany<Expense, $this> */
    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }
}
