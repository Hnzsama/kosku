<?php

namespace Database\Factories;

use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\Tenant;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Invoice>
 */
class InvoiceFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $amount = 1_500_000;

        return [
            'invoice_number' => 'INV-'.now()->format('Ym').'-'.fake()->unique()->numerify('####'),
            'lease_id' => Lease::factory(),
            'tenant_id' => Tenant::factory(),
            'type' => InvoiceType::MonthlyRent,
            'period_month' => now()->format('Y-m'),
            'amount' => $amount,
            'late_fee_amount' => 0,
            'total_amount' => $amount,
            'paid_amount' => 0,
            'due_date' => now()->addDays(5)->toDateString(),
            'status' => InvoiceStatus::Unpaid,
            'notes' => null,
            'paid_at' => null,
        ];
    }

    public function paid(): static
    {
        return $this->state(fn (array $attributes): array => [
            'paid_amount' => $attributes['total_amount'],
            'status' => InvoiceStatus::Paid,
            'paid_at' => now(),
        ]);
    }

    public function overdue(): static
    {
        return $this->state(fn (array $attributes): array => [
            'due_date' => now()->subDays(3)->toDateString(),
            'status' => InvoiceStatus::Overdue,
        ]);
    }
}
