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

    /** @return HasMany<FundTransaction, $this> */
    public function transactions(): HasMany
    {
        return $this->hasMany(FundTransaction::class)->latest('transaction_date');
    }

    /** @return HasMany<FundTransaction, $this> */
    public function contributions(): HasMany
    {
        return $this->transactions()->where('type', 'contribution');
    }

    /** @return HasMany<FundTransaction, $this> */
    public function withdrawals(): HasMany
    {
        return $this->transactions()->where('type', 'withdrawal');
    }
}
