<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property float|null $total_giving
 */
class Event extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'date',
        'type',
        'notes',
        'created_by',
    ];

    protected $casts = [
        'date' => 'date',
    ];

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** @return HasMany<GivingRecord, $this> */
    public function givingRecords(): HasMany
    {
        return $this->hasMany(GivingRecord::class);
    }

    // ponytail: explicit attendance — members who attended, independent of giving
    /** @return BelongsToMany<Member, $this> */
    public function attendees(): BelongsToMany
    {
        return $this->belongsToMany(Member::class, 'event_member')->withTimestamps();
    }
}
