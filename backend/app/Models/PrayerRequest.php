<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PrayerRequest extends Model
{
    use HasFactory;

    protected $fillable = [
        'member_id',
        'assigned_to',
        'created_by',
        'title',
        'description',
        'category',
        'priority',
        'status',
        'is_confidential',
        'is_answered',
        'answered_at',
        'answer_notes',
    ];

    protected $casts = [
        'is_confidential' => 'boolean',
        'is_answered' => 'boolean',
        'answered_at' => 'date',
    ];

    public function member(): BelongsTo
    {
        return $this->belongsTo(Member::class);
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
