<?php

namespace App\Policies;

use App\Models\Member;
use App\Models\User;

class MemberPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'leader', 'finance_staff', 'guest']);
    }

    public function create(User $user): bool
    {
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'leader']);
    }

    public function update(User $user, Member $member): bool
    {
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'leader']);
    }

    public function delete(User $user, Member $member): bool
    {
        return $user->hasAnyRole(['super_admin', 'head_pastor']);
    }
}
