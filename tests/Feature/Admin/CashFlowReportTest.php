<?php

use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\Expense;
use App\Models\Payment;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
});

test('only owner can view cash flow report and see accurate totals', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    Payment::factory()->create([
        'status' => PaymentStatus::Settlement,
        'amount' => 1500000,
        'paid_at' => now('Asia/Jakarta'),
    ]);

    Payment::factory()->create([
        'status' => PaymentStatus::Pending,
        'amount' => 999999,
        'paid_at' => null,
    ]);

    Expense::factory()->create([
        'amount' => 300000,
        'expense_date' => now('Asia/Jakarta')->toDateString(),
    ]);

    $this->actingAs($staff)
        ->get(route('admin.reports.cash-flow'))
        ->assertForbidden();

    $this->actingAs($owner)
        ->get(route('admin.reports.cash-flow'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/reports/cash-flow')
            ->where('stats.total_income', 1500000)
            ->where('stats.total_expense', 300000)
            ->where('stats.net_cash_flow', 1200000)
            ->has('entries.data', 2)
        );
});

test('owner can export cash flow report as csv', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    Expense::factory()->create([
        'title' => 'Token Listrik',
        'amount' => 250000,
        'expense_date' => now('Asia/Jakarta')->toDateString(),
    ]);

    $response = $this->actingAs($owner)
        ->get(route('admin.reports.cash-flow.export'));

    $response->assertOk();
    expect($response->headers->get('content-type'))->toContain('text/csv');
    expect($response->streamedContent())->toContain('Token Listrik');
});
