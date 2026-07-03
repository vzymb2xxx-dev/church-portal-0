<?php

namespace App\Policies;

use App\Models\Fund;
use App\Models\User;

class FundPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']);
    }

    public function create(User $user): bool
    {
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']);
    }

    public function update(User $user, Fund $fund): bool
    {
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']);
    }

    public function delete(User $user, Fund $fund): bool
    {
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']);
    }
}
