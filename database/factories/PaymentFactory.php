<?php

namespace Database\Factories;

use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\Invoice;
use App\Models\Payment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Payment>
 */
class PaymentFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'invoice_id' => Invoice::factory(),
            'order_id' => 'KOS-'.fake()->unique()->numerify('######-####'),
            'method' => PaymentMethod::Midtrans,
            'amount' => 1_500_000,
            'status' => PaymentStatus::Pending,
            'snap_token' => fake()->uuid(),
            'snap_redirect_url' => null,
            'midtrans_transaction_id' => null,
            'midtrans_payment_type' => null,
            'raw_webhook_payload' => null,
            'recorded_by' => null,
            'paid_at' => null,
            'notes' => null,
        ];
    }

    public function settled(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => PaymentStatus::Settlement,
            'paid_at' => now(),
        ]);
    }

    public function cash(): static
    {
        return $this->state(fn (array $attributes): array => [
            'method' => PaymentMethod::Cash,
            'status' => PaymentStatus::Settlement,
            'snap_token' => null,
            'paid_at' => now(),
        ]);
    }
}
