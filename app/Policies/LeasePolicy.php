<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Lease;
use App\Models\User;

class LeasePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === UserRole::Owner
            || ($user->role === UserRole::Staff && $user->can('leases.view'));
    }

    public function view(User $user, Lease $lease): bool
    {
        return match ($user->role) {
            UserRole::Owner => true,
            UserRole::Staff => $user->can('leases.view'),
            UserRole::Tenant => $lease->tenant->user_id === $user->id && $user->can('leases.view'),
        };
    }

    public function create(User $user): bool
    {
        return $user->role === UserRole::Owner || $user->can('leases.create');
    }

    public function update(User $user, Lease $lease): bool
    {
        return $user->role === UserRole::Owner || $user->can('leases.update');
    }
}
