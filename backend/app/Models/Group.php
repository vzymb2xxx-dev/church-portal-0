<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Group extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'coordinator_id',
        'description',
    ];

    public function coordinator(): BelongsTo
    {
        return $this->belongsTo(Member::class, 'coordinator_id');
    }

    public function members(): HasMany
    {
        return $this->hasMany(Member::class);
    }
}
