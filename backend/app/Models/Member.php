<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Member extends Model
{
    protected $fillable = [
        'name',
        'phone',
        'email',
        'status',
        'group_id',
        'growth_stage',
        'notes',
    ];

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function coordinatedGroups(): HasMany
    {
        return $this->hasMany(Group::class, 'coordinator_id');
    }
}
