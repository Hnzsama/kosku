<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Tenant;
use App\Models\User;

class TenantPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === UserRole::Owner
            || ($user->role === UserRole::Staff && $user->can('tenants.view'));
    }

    public function view(User $user, Tenant $tenant): bool
    {
        return match ($user->role) {
            UserRole::Owner => true,
            UserRole::Staff => $user->can('tenants.view'),
            UserRole::Tenant => $tenant->user_id === $user->id && $user->can('tenants.view'),
        };
    }

    public function create(User $user): bool
    {
        return $user->role === UserRole::Owner || $user->can('tenants.create');
    }

    public function update(User $user, Tenant $tenant): bool
    {
        return $user->role === UserRole::Owner || $user->can('tenants.update');
    }

    public function delete(User $user, Tenant $tenant): bool
    {
        return $user->role === UserRole::Owner || $user->can('tenants.delete');
    }
}
