<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Expense;
use App\Models\User;

class ExpensePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === UserRole::Owner || $user->can('expenses.view');
    }

    public function view(User $user, Expense $expense): bool
    {
        return $user->role === UserRole::Owner || $user->can('expenses.view');
    }

    public function create(User $user): bool
    {
        return $user->role === UserRole::Owner || $user->can('expenses.create');
    }

    public function update(User $user, Expense $expense): bool
    {
        if ($user->role === UserRole::Owner) {
            return true;
        }

        return $user->role === UserRole::Staff
            && $user->can('expenses.update')
            && $expense->recorded_by === $user->id
            && $expense->created_at !== null
            && $expense->created_at->greaterThan(now()->subHours(24));
    }

    public function delete(User $user, Expense $expense): bool
    {
        if ($user->role === UserRole::Owner) {
            return true;
        }

        return $user->role === UserRole::Staff
            && $user->can('expenses.delete')
            && $expense->recorded_by === $user->id
            && $expense->created_at !== null
            && $expense->created_at->greaterThan(now()->subHours(24));
    }
}
