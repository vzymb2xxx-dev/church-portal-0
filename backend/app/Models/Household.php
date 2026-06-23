<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Household extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'address',
        'phone',
        'notes',
    ];

    public function members(): HasMany
    {
        return $this->hasMany(Member::class);
    }
}
