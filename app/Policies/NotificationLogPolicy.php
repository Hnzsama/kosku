<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\NotificationLog;
use App\Models\User;

class NotificationLogPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === UserRole::Owner || $user->can('notifications.view');
    }

    public function retry(User $user, NotificationLog $notificationLog): bool
    {
        return $user->role === UserRole::Owner || $user->can('notifications.retry');
    }
}
