<?php

namespace Database\Factories;

use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Models\Room;
use App\Models\Tenant;
use App\Models\Ticket;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Ticket>
 */
class TicketFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $samples = [
            ['category' => TicketCategory::Ac, 'title' => 'AC kurang dingin & berisik', 'desc' => 'AC terasa tidak sedingin biasanya sejak semalam dan terdengar suara getaran halus.'],
            ['category' => TicketCategory::Plumbing, 'title' => 'Keran kamar mandi menetes', 'desc' => 'Keran wastafel tetap menetes meskipun sudah ditutup rapat.'],
            ['category' => TicketCategory::Electrical, 'title' => 'Lampu utama kamar berkedip', 'desc' => 'Lampu LED kamar berkedip-kedip saat dinyalakan sore hari.'],
            ['category' => TicketCategory::Other, 'title' => 'Sinyal WiFi lantai 2 melambat', 'desc' => 'Koneksi WiFi sering putus-putus saat jam kerja malam.'],
            ['category' => TicketCategory::Furniture, 'title' => 'Engsel pintu lemari longgar', 'desc' => 'Engsel pintu lemari bagian bawah agak kendur dan perlu dikencangkan.'],
        ];

        $sample = fake()->randomElement($samples);

        return [
            'ticket_number' => 'TKT-'.now()->format('Ym').'-'.fake()->unique()->numerify('####'),
            'room_id' => Room::factory(),
            'tenant_id' => Tenant::factory(),
            'assigned_to' => null,
            'category' => $sample['category'],
            'priority' => fake()->randomElement(TicketPriority::cases()),
            'title' => $sample['title'],
            'description' => $sample['desc'],
            'attachment_paths' => [],
            'status' => TicketStatus::Open,
            'resolution_notes' => null,
            'resolved_at' => null,
        ];
    }

    public function inProgress(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => TicketStatus::InProgress,
        ]);
    }

    public function resolved(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => TicketStatus::Resolved,
            'resolution_notes' => 'Sudah diperbaiki dan dicek kembali berfungsi normal.',
            'resolved_at' => now(),
        ]);
    }
}
