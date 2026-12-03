<?php

namespace Database\Factories;

use App\Enums\LeaseStatus;
use App\Models\Lease;
use App\Models\Room;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Lease>
 */
class LeaseFactory extends Factory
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
            'tenant_id' => Tenant::factory(),
            'status' => LeaseStatus::Active,
            'booking_date' => now()->subDays(5)->toDateString(),
            'check_in_date' => now()->subDays(3)->toDateString(),
            'due_day' => 5,
            'end_date' => null,
            'monthly_rent' => 1_500_000,
            'deposit_amount' => 500_000,
            'deposit_paid' => 500_000,
            'deposit_refunded' => 0,
            'deposit_deduction' => 0,
            'deposit_notes' => null,
            'prorate_first_month' => false,
            'check_in_inventory_snapshot' => null,
            'check_out_inventory_snapshot' => null,
            'created_by' => User::factory()->staff(),
        ];
    }

    public function booked(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => LeaseStatus::Booked,
            'check_in_date' => null,
            'deposit_paid' => 0,
        ]);
    }

    public function ended(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => LeaseStatus::Ended,
            'end_date' => now()->toDateString(),
        ]);
    }
}
