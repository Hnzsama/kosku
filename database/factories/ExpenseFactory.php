<?php

namespace Database\Factories;

use App\Enums\ExpenseCategory;
use App\Models\Expense;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Expense>
 */
class ExpenseFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $samples = [
            ['category' => ExpenseCategory::Electricity, 'title' => 'Token Listrik Induk & Koridor', 'amount' => 750_000],
            ['category' => ExpenseCategory::Water, 'title' => 'Tagihan Air PDAM Bulanan', 'amount' => 320_000],
            ['category' => ExpenseCategory::Internet, 'title' => 'Langganan WiFi Biznet 150 Mbps', 'amount' => 450_000],
            ['category' => ExpenseCategory::Cleaning, 'title' => 'Perlengkapan Kebersihan & Sapu Pel', 'amount' => 185_000],
            ['category' => ExpenseCategory::Maintenance, 'title' => 'Servis Cuci AC & Isi Freon', 'amount' => 350_000],
            ['category' => ExpenseCategory::Other, 'title' => 'Iuran Keamanan & Sampah RT/RW', 'amount' => 150_000],
        ];

        $sample = fake()->randomElement($samples);

        return [
            'category' => $sample['category'],
            'title' => $sample['title'],
            'amount' => $sample['amount'],
            'expense_date' => now()->subDays(fake()->numberBetween(0, 20))->toDateString(),
            'ticket_id' => null,
            'receipt_path' => null,
            'notes' => null,
            'recorded_by' => User::factory()->staff(),
        ];
    }
}
