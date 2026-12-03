<?php

namespace Database\Factories;

use App\Models\RoomType;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<RoomType>
 */
class RoomTypeFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->unique()->randomElement(['Standard Non-AC', 'Deluxe AC', 'VIP Balkon', 'Executive Studio']),
            'description' => fake()->sentence(),
            'base_monthly_price' => fake()->randomElement([900_000, 1_200_000, 1_650_000, 2_200_000]),
            'deposit_amount' => fake()->randomElement([500_000, 750_000, 1_000_000]),
            'facilities' => ['Kasur', 'Lemari', 'Meja Belajar', 'Kamar Mandi Dalam'],
        ];
    }
}
