<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\RoomType;
use App\Models\User;

class RoomTypePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === UserRole::Owner || $user->can('room-types.view');
    }

    public function view(User $user, RoomType $roomType): bool
    {
        return $user->role === UserRole::Owner || $user->can('room-types.view');
    }

    public function create(User $user): bool
    {
        return $user->role === UserRole::Owner || $user->can('room-types.create');
    }

    public function update(User $user, RoomType $roomType): bool
    {
        return $user->role === UserRole::Owner || $user->can('room-types.update');
    }

    public function delete(User $user, RoomType $roomType): bool
    {
        return $user->role === UserRole::Owner || $user->can('room-types.delete');
    }
}
