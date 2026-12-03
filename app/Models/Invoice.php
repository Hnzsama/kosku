<?php

namespace App\Models;

use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use Database\Factories\InvoiceFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $invoice_number
 * @property int $lease_id
 * @property int $tenant_id
 * @property InvoiceType $type
 * @property string|null $period_month
 * @property int $amount
 * @property int $late_fee_amount
 * @property int $total_amount
 * @property int $paid_amount
 * @property Carbon $due_date
 * @property InvoiceStatus $status
 * @property string|null $notes
 * @property Carbon|null $paid_at
 */
#[Fillable([
    'invoice_number',
    'lease_id',
    'tenant_id',
    'type',
    'period_month',
    'amount',
    'late_fee_amount',
    'total_amount',
    'paid_amount',
    'due_date',
    'status',
    'notes',
    'paid_at',
])]
class Invoice extends Model
{
    /** @use HasFactory<InvoiceFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => InvoiceType::class,
            'amount' => 'integer',
            'late_fee_amount' => 'integer',
            'total_amount' => 'integer',
            'paid_amount' => 'integer',
            'due_date' => 'date',
            'status' => InvoiceStatus::class,
            'paid_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Lease, $this> */
    public function lease(): BelongsTo
    {
        return $this->belongsTo(Lease::class);
    }

    /** @return BelongsTo<Tenant, $this> */
    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    /** @return HasMany<Payment, $this> */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /** @return HasMany<NotificationLog, $this> */
    public function notificationLogs(): HasMany
    {
        return $this->hasMany(NotificationLog::class);
    }
}
