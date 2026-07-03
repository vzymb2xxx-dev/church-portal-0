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

    /** @return BelongsTo<Group, $this> */
    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    /** @return BelongsTo<Member, $this> */
    public function leader(): BelongsTo
    {
        return $this->belongsTo(Member::class, 'leader_id');
    }

    /** @return BelongsTo<Household, $this> */
    public function household(): BelongsTo
    {
        return $this->belongsTo(Household::class);
    }

    /** @return HasMany<Member, $this> */
    public function disciples(): HasMany
    {
        return $this->hasMany(Member::class, 'leader_id');
    }

    /** @return HasMany<GrowthLog, $this> */
    public function growthLogs(): HasMany
    {
        return $this->hasMany(GrowthLog::class)->latest();
    }

    /** @return HasMany<GivingRecord, $this> */
    public function givingRecords(): HasMany
    {
        return $this->hasMany(GivingRecord::class)->latest('given_at');
    }

    /** @return BelongsToMany<Event, $this> */
    public function attendedEvents(): BelongsToMany
    {
        return $this->belongsToMany(Event::class, 'event_member')->withTimestamps();
    }

    /** @return HasOne<GrowthLog, $this> */
    public function latestGrowthLog(): HasOne
    {
        return $this->hasOne(GrowthLog::class)->latestOfMany();
    }

    /** @return BelongsToMany<Lesson, $this> */
    public function lessons(): BelongsToMany
    {
        return $this->belongsToMany(Lesson::class, 'lesson_member')
            ->withPivot(['completed_at', 'completed_by'])
            ->withTimestamps();
    }

    /** @return HasMany<ServiceAssignment, $this> */
    public function serviceAssignments(): HasMany
    {
        return $this->hasMany(ServiceAssignment::class);
    }

    /** @return BelongsToMany<Ministry, $this, MinistryMemberPivot> */
    public function ministries(): BelongsToMany
    {
        return $this->belongsToMany(Ministry::class, 'ministry_member')
            ->using(MinistryMemberPivot::class)
            ->withPivot('role')
            ->withTimestamps();
    }
}
