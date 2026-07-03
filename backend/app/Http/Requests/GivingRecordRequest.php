<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class GivingRecordRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'member_id' => ['nullable', 'exists:members,id'],
            'group_id' => ['nullable', 'exists:groups,id'],
            'event_id' => ['nullable', 'exists:events,id'],
            'fund_id' => ['nullable', 'exists:funds,id'],
            'type' => ['required', 'in:tithe,offering,pledge,donation,others'],
            'amount' => ['required', 'decimal:0,2', 'min:0.01'],
            'currency_iso' => ['required', 'string', 'size:3', 'in:USD,EUR,GBP,SGD,PHP'],
            'given_at' => ['required', 'date'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
