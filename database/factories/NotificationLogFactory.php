<?php

namespace Database\Factories;

use App\Enums\NotificationChannel;
use App\Enums\NotificationStatus;
use App\Models\Invoice;
use App\Models\NotificationLog;
use App\Models\Tenant;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<NotificationLog>
 */
class NotificationLogFactory extends Factory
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
            'tenant_id' => Tenant::factory(),
            'channel' => NotificationChannel::Email,
            'template_key' => 'reminder_h_minus_3',
            'recipient' => fake()->safeEmail(),
            'payload' => [
                'subject' => 'Pengingat Tagihan Sewa KosKu',
                'body' => 'Halo, tagihan sewa bulanan Anda akan segera jatuh tempo. Mohon lakukan pembayaran melalui Portal Penghuni.',
            ],
            'status' => NotificationStatus::Sent,
            'attempts' => 1,
            'provider' => 'smtp',
            'provider_message_id' => 'msg-'.fake()->numerify('######'),
            'error_message' => null,
            'sent_at' => now(),
        ];
    }

    public function whatsapp(): static
    {
        return $this->state(fn (array $attributes): array => [
            'channel' => NotificationChannel::Whatsapp,
            'recipient' => '08'.fake()->numerify('##########'),
            'provider' => 'fonnte',
        ]);
    }

    public function failed(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => NotificationStatus::Failed,
            'attempts' => 3,
            'provider_message_id' => null,
            'error_message' => 'Gateway timeout: nomor tujuan tidak merespons atau sedang offline.',
            'sent_at' => null,
        ]);
    }
}
