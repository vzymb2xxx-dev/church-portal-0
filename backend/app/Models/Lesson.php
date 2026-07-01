<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Lesson extends Model
{
    protected $fillable = ['name', 'track', 'sort_order'];

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(Member::class, 'lesson_member')
            ->withPivot(['completed_at', 'completed_by'])
            ->withTimestamps();
    }
}
