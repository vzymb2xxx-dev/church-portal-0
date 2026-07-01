<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Member extends Model
{
    use HasFactory;

    protected $casts = [
        'evangelism_date' => 'date',
    ];

    protected $fillable = [
        'name',
        'phone',
        'email',
        'status',
        'group_id',
        'leader_id',
        'household_id',
        'growth_stage',
        'church_role',
        'notes',
        'evangelism_date',
    ];

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function leader(): BelongsTo
    {
        return $this->belongsTo(Member::class, 'leader_id');
    }

    public function household(): BelongsTo
    {
        return $this->belongsTo(Household::class);
    }

    public function disciples(): HasMany
    {
        return $this->hasMany(Member::class, 'leader_id');
    }

    public function growthLogs(): HasMany
    {
        return $this->hasMany(GrowthLog::class)->latest();
    }

    public function givingRecords(): HasMany
    {
        return $this->hasMany(GivingRecord::class)->latest('given_at');
    }

    public function attendedEvents()
    {
        return $this->belongsToMany(Event::class, 'event_member')->withTimestamps();
    }

    public function latestGrowthLog(): HasOne
    {
        return $this->hasOne(GrowthLog::class)->latestOfMany();
    }

    public function lessons(): BelongsToMany
    {
        return $this->belongsToMany(Lesson::class, 'lesson_member')
            ->withPivot(['completed_at', 'completed_by'])
            ->withTimestamps();
    }

    public function serviceAssignments(): HasMany
    {
        return $this->hasMany(ServiceAssignment::class);
    }

    public function ministries(): BelongsToMany
    {
        return $this->belongsToMany(Ministry::class, 'ministry_member')
            ->withPivot('role')
            ->withTimestamps();
    }
}
