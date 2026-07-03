<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

/**
 * @property string $role
 */
class MinistryMemberPivot extends Pivot
{
    protected $table = 'ministry_member';

    protected $fillable = ['role'];
}
