<?php

namespace App\Models;

use App\Enums\InventoryCondition;
use Database\Factories\RoomInventoryFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $room_id
 * @property string $item_name
 * @property int $quantity
 * @property InventoryCondition $condition
 * @property string|null $notes
 */
#[Fillable(['room_id', 'item_name', 'quantity', 'condition', 'notes'])]
class RoomInventory extends Model
{
    /** @use HasFactory<RoomInventoryFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'condition' => InventoryCondition::class,
        ];
    }

    /** @return BelongsTo<Room, $this> */
    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }
}
