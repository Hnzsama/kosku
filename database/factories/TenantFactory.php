<?php

namespace Database\Factories;

use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Tenant>
 */
class TenantFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory()->tenant(),
            'nik' => fake()->unique()->numerify('3174############'),
            'emergency_contact_name' => fake()->name(),
            'emergency_contact_phone' => fake()->numerify('08##########'),
            'occupation' => fake()->randomElement(['Karyawan', 'Mahasiswa', 'Wiraswasta', 'Freelancer']),
            'id_card_path' => null,
            'notes' => null,
        ];
    }
}
