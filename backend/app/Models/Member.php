<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Member extends Model
{
    use HasFactory;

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

    public function growthLogs(): HasMany
    {
        return $this->hasMany(GrowthLog::class)->latest();
    }

    public function latestGrowthLog(): HasOne
    {
        return $this->hasOne(GrowthLog::class)->latestOfMany();
    }
}
