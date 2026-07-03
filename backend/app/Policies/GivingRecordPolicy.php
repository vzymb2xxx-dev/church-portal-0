<?php

namespace App\Policies;

use App\Models\GivingRecord;
use App\Models\User;

class GivingRecordPolicy
{
    public function viewAny(User $user): bool
    {
        // leaders can also view giving records (with filtered results — controller handles the scope)
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff', 'leader']);
    }

    public function create(User $user): bool
    {
        // leaders can submit giving records; controller sets status = pending for them
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff', 'leader']);
    }

    public function approve(User $user, GivingRecord $record): bool
    {
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']);
    }

    public function reject(User $user, GivingRecord $record): bool
    {
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']);
    }

    public function delete(User $user, GivingRecord $record): bool
    {
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']);
    }
}
