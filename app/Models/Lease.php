<?php

namespace App\Models;

use App\Enums\LeaseStatus;
use Database\Factories\LeaseFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $room_id
 * @property int $tenant_id
 * @property LeaseStatus $status
 * @property int $due_day
 * @property int $monthly_rent
 * @property int $deposit_amount
 * @property int $deposit_paid
 * @property int $deposit_refunded
 * @property int $deposit_deduction
 * @property bool $prorate_first_month
 * @property int $created_by
 */
#[Fillable([
    'room_id',
    'tenant_id',
    'status',
    'booking_date',
    'check_in_date',
    'due_day',
    'end_date',
    'monthly_rent',
    'deposit_amount',
    'deposit_paid',
    'deposit_refunded',
    'deposit_deduction',
    'deposit_notes',
    'prorate_first_month',
    'check_in_inventory_snapshot',
    'check_out_inventory_snapshot',
    'created_by',
])]
class Lease extends Model
{
    /** @use HasFactory<LeaseFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => LeaseStatus::class,
            'booking_date' => 'date',
            'check_in_date' => 'date',
            'due_day' => 'integer',
            'end_date' => 'date',
            'monthly_rent' => 'integer',
            'deposit_amount' => 'integer',
            'deposit_paid' => 'integer',
            'deposit_refunded' => 'integer',
            'deposit_deduction' => 'integer',
            'prorate_first_month' => 'boolean',
            'check_in_inventory_snapshot' => 'array',
            'check_out_inventory_snapshot' => 'array',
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
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** @return HasMany<Invoice, $this> */
    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }
}
