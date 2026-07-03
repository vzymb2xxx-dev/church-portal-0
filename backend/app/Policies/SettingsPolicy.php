<?php

namespace App\Policies;

use App\Models\User;

class SettingsPolicy
{
    public function reset(User $user): bool
    {
        return $user->hasAnyRole(['super_admin']);
    }

    public function loadDemo(User $user): bool
    {
        return $user->hasAnyRole(['super_admin']);
    }
}
