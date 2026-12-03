<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Ticket;
use App\Models\User;

class TicketPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === UserRole::Owner
            || ($user->role === UserRole::Staff && $user->can('tickets.view'));
    }

    public function view(User $user, Ticket $ticket): bool
    {
        return match ($user->role) {
            UserRole::Owner => true,
            UserRole::Staff => $user->can('tickets.view'),
            UserRole::Tenant => $ticket->tenant->user_id === $user->id && $user->can('tickets.view'),
        };
    }

    public function create(User $user): bool
    {
        return $user->role === UserRole::Owner || $user->can('tickets.create');
    }

    public function update(User $user, Ticket $ticket): bool
    {
        return $user->role === UserRole::Owner || $user->can('tickets.update');
    }

    public function delete(User $user, Ticket $ticket): bool
    {
        return $user->role === UserRole::Owner || $user->can('tickets.delete');
    }
}
