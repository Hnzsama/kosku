<?php

namespace App\Models;

use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use Database\Factories\PaymentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $invoice_id
 * @property string $order_id
 * @property PaymentMethod $method
 * @property string|null $payment_channel
 * @property int $amount
 * @property int $admin_fee
 * @property PaymentStatus $status
 * @property string|null $snap_token
 * @property string|null $snap_redirect_url
 * @property string|null $va_number
 * @property string|null $qris_url
 * @property string|null $qris_string
 * @property string|null $midtrans_transaction_id
 * @property string|null $midtrans_payment_type
 * @property array<string, mixed>|null $raw_webhook_payload
 * @property int|null $recorded_by
 * @property Carbon|null $paid_at
 * @property Carbon|null $expires_at
 * @property string|null $notes
 */
#[Fillable([
    'invoice_id',
    'order_id',
    'method',
    'payment_channel',
    'amount',
    'admin_fee',
    'status',
    'snap_token',
    'snap_redirect_url',
    'va_number',
    'qris_url',
    'qris_string',
    'midtrans_transaction_id',
    'midtrans_payment_type',
    'raw_webhook_payload',
    'recorded_by',
    'paid_at',
    'expires_at',
    'notes',
])]
class Payment extends Model
{
    /** @use HasFactory<PaymentFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'method' => PaymentMethod::class,
            'amount' => 'integer',
            'admin_fee' => 'integer',
            'status' => PaymentStatus::class,
            'raw_webhook_payload' => 'array',
            'paid_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Invoice, $this> */
    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class);
    }

    /** @return BelongsTo<User, $this> */
    public function recordedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
