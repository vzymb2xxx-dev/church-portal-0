<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Ministry extends Model
{
    protected $fillable = ['name', 'description'];

    /** @return BelongsToMany<Member, $this, MinistryMemberPivot> */
    public function members(): BelongsToMany
    {
        return $this->belongsToMany(Member::class, 'ministry_member')
            ->using(MinistryMemberPivot::class)
            ->withPivot('role')
            ->withTimestamps();
    }
}
