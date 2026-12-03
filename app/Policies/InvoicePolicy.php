<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Invoice;
use App\Models\User;

class InvoicePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === UserRole::Owner
            || ($user->role === UserRole::Staff && $user->can('invoices.view'));
    }

    public function view(User $user, Invoice $invoice): bool
    {
        return match ($user->role) {
            UserRole::Owner => true,
            UserRole::Staff => $user->can('invoices.view'),
            UserRole::Tenant => $invoice->tenant->user_id === $user->id && $user->can('invoices.view'),
        };
    }

    public function create(User $user): bool
    {
        return $user->role === UserRole::Owner || $user->can('invoices.create');
    }

    public function recordPayment(User $user, Invoice $invoice): bool
    {
        return $user->role === UserRole::Owner || $user->can('invoices.update');
    }

    public function cancel(User $user, Invoice $invoice): bool
    {
        return $user->role === UserRole::Owner || $user->can('invoices.delete');
    }
}
