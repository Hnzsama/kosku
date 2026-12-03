<?php

namespace Database\Factories;

use App\Enums\InventoryCondition;
use App\Models\Room;
use App\Models\RoomInventory;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<RoomInventory>
 */
class RoomInventoryFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'room_id' => Room::factory(),
            'item_name' => fake()->randomElement(['Kasur Queen', 'Lemari Pakaian', 'Meja Belajar', 'Kursi', 'Unit AC', 'Remote AC', 'Kunci Kamar']),
            'quantity' => 1,
            'condition' => InventoryCondition::Good,
            'notes' => null,
        ];
    }
}
