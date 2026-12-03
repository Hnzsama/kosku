<?php

namespace Database\Factories;

use App\Enums\AnnouncementAudience;
use App\Models\Announcement;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Announcement>
 */
class AnnouncementFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $samples = [
            [
                'title' => 'Jadwal Pembersihan Toren Air & Fogging',
                'body' => 'Diberitahukan kepada seluruh penghuni bahwa pembersihan toren air dan fogging area kos akan dilaksanakan hari Minggu pukul 09.00–11.30 WIB.',
            ],
            [
                'title' => 'Pengingat Parkir Motor & Keamanan Gerbang',
                'body' => 'Mohon pastikan motor terkunci stang dan gerbang utama selalu ditutup kembali setelah pukul 22.00 WIB demi keamanan bersama.',
            ],
            [
                'title' => 'Pemeliharaan Jaringan WiFi Bulanan',
                'body' => 'Akan dilakukan restart router berkala pada hari Rabu pukul 02.00 WIB selama kurang lebih 10 menit.',
            ],
        ];

        $sample = fake()->randomElement($samples);

        return [
            'title' => $sample['title'],
            'body' => $sample['body'],
            'target_audience' => AnnouncementAudience::All,
            'target_meta' => null,
            'is_pinned' => false,
            'published_at' => now(),
            'created_by' => User::factory()->owner(),
        ];
    }
}
