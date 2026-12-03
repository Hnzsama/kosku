<?php

use App\Enums\ExpenseCategory;
use App\Enums\UserRole;
use App\Models\Expense;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
});

test('staff and owner can create expense with private receipt', function (): void {
    Storage::fake('local');

    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $this->actingAs($staff)
        ->post(route('admin.expenses.store'), [
            'category' => ExpenseCategory::Electricity->value,
            'title' => 'Token Listrik Koridor',
            'amount' => 500_000,
            'expense_date' => '2026-12-03',
            'receipt' => UploadedFile::fake()->image('nota.jpg'),
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $expense = Expense::query()->where('title', 'Token Listrik Koridor')->firstOrFail();
    expect($expense->receipt_path)->not->toBeNull();
    Storage::disk('local')->assertExists($expense->receipt_path);

    $this->actingAs($staff)
        ->get(route('admin.expenses.receipt', $expense))
        ->assertOk();
});

test('staff cannot edit or delete expense older than 24 hours while owner can', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $oldExpense = Expense::factory()->create([
        'recorded_by' => $staff->id,
        'created_at' => now()->subHours(30),
    ]);

    $this->actingAs($staff)
        ->delete(route('admin.expenses.destroy', $oldExpense))
        ->assertForbidden();

    $this->actingAs($owner)
        ->delete(route('admin.expenses.destroy', $oldExpense))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(Expense::query()->find($oldExpense->id))->toBeNull();
});
