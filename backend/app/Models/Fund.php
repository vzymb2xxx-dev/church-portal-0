<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Fund extends Model
{
    protected $fillable = [
        'name',
        'purpose',
        'target_amount',
        'currency_iso',
        'active',
        'notes',
    ];

    protected $casts = [
        'target_amount' => 'decimal:2',
        'active' => 'boolean',
    ];

    public function transactions(): HasMany
    {
        return $this->hasMany(FundTransaction::class)->latest('transaction_date');
    }

    public function contributions(): HasMany
    {
        return $this->transactions()->where('type', 'contribution');
    }

    public function withdrawals(): HasMany
    {
        return $this->transactions()->where('type', 'withdrawal');
    }
}
