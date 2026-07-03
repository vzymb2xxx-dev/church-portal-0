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
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff', 'leader', 'guest']);
    }

    public function update(User $user, GivingRecord $record): bool
    {
        // finance roles can edit any record; leaders can only edit their own pending/rejected (enforced further in controller)
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff'])
            || ($user->hasAnyRole(['leader']) && $record->recorded_by === $user->id && in_array($record->status, ['pending', 'rejected']));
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
