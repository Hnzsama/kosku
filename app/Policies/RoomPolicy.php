<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Room;
use App\Models\User;

class RoomPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === UserRole::Owner || $user->can('rooms.view');
    }

    public function view(User $user, Room $room): bool
    {
        return $user->role === UserRole::Owner || $user->can('rooms.view');
    }

    public function create(User $user): bool
    {
        return $user->role === UserRole::Owner || $user->can('rooms.create');
    }

    public function update(User $user, Room $room): bool
    {
        return $user->role === UserRole::Owner || $user->can('rooms.update');
    }

    public function delete(User $user, Room $room): bool
    {
        return $user->role === UserRole::Owner || $user->can('rooms.delete');
    }
}
