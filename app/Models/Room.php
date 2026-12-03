<?php

namespace App\Models;

use App\Enums\RoomStatus;
use Database\Factories\RoomFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $room_type_id
 * @property string $code
 * @property int $floor
 * @property int|null $monthly_price
 * @property RoomStatus $status
 * @property string|null $notes
 */
#[Fillable(['room_type_id', 'code', 'floor', 'monthly_price', 'status', 'notes'])]
class Room extends Model
{
    /** @use HasFactory<RoomFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'floor' => 'integer',
            'monthly_price' => 'integer',
            'status' => RoomStatus::class,
        ];
    }

    /** @return BelongsTo<RoomType, $this> */
    public function roomType(): BelongsTo
    {
        return $this->belongsTo(RoomType::class);
    }

    /** @return HasMany<RoomInventory, $this> */
    public function inventories(): HasMany
    {
        return $this->hasMany(RoomInventory::class);
    }

    /** @return HasMany<RoomImage, $this> */
    public function images(): HasMany
    {
        return $this->hasMany(RoomImage::class)->orderBy('sort_order')->orderBy('id');
    }

    /** @return HasMany<Lease, $this> */
    public function leases(): HasMany
    {
        return $this->hasMany(Lease::class);
    }

    /** @return HasMany<Ticket, $this> */
    public function tickets(): HasMany
    {
        return $this->hasMany(Ticket::class);
    }

    public function effectiveMonthlyPrice(): int
    {
        return $this->monthly_price ?? $this->roomType->base_monthly_price;
    }
}
