<?php

namespace Database\Factories;

use App\Enums\RoomStatus;
use App\Models\Room;
use App\Models\RoomType;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Room>
 */
class RoomFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'room_type_id' => RoomType::factory(),
            'code' => strtoupper(fake()->unique()->bothify('?-###')),
            'floor' => fake()->numberBetween(1, 3),
            'monthly_price' => null,
            'status' => RoomStatus::Available,
            'notes' => null,
        ];
    }

    public function occupied(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => RoomStatus::Occupied,
        ]);
    }

    public function booked(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => RoomStatus::Booked,
        ]);
    }

    public function maintenance(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => RoomStatus::Maintenance,
        ]);
    }
}
