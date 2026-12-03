<?php

namespace App\Models;

use App\Enums\NotificationChannel;
use App\Enums\NotificationStatus;
use Database\Factories\NotificationLogFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $invoice_id
 * @property int $tenant_id
 * @property NotificationChannel $channel
 * @property string $template_key
 * @property string $recipient
 * @property array<string, mixed>|null $payload
 * @property NotificationStatus $status
 * @property int $attempts
 * @property string $provider
 * @property string|null $provider_message_id
 * @property string|null $error_message
 * @property Carbon|null $sent_at
 */
#[Fillable([
    'invoice_id',
    'tenant_id',
    'channel',
    'template_key',
    'recipient',
    'payload',
    'status',
    'attempts',
    'provider',
    'provider_message_id',
    'error_message',
    'sent_at',
])]
class NotificationLog extends Model
{
    /** @use HasFactory<NotificationLogFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'channel' => NotificationChannel::class,
            'payload' => 'array',
            'status' => NotificationStatus::class,
            'attempts' => 'integer',
            'sent_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Invoice, $this> */
    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class);
    }

    /** @return BelongsTo<Tenant, $this> */
    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }
}
