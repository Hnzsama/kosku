<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Announcement;
use App\Models\User;

class AnnouncementPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === UserRole::Owner || $user->can('announcements.view');
    }

    public function create(User $user): bool
    {
        return $user->role === UserRole::Owner || $user->can('announcements.create');
    }

    public function update(User $user, Announcement $announcement): bool
    {
        return $user->role === UserRole::Owner || $user->can('announcements.update');
    }

    public function delete(User $user, Announcement $announcement): bool
    {
        return $user->role === UserRole::Owner || $user->can('announcements.delete');
    }
}
