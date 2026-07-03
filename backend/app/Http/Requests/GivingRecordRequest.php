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
        $sometimes = $this->isMethod('PATCH') || $this->isMethod('PUT');

        return [
            'member_id' => ['nullable', 'exists:members,id'],
            'group_id' => ['nullable', 'exists:groups,id'],
            'event_id' => ['nullable', 'exists:events,id'],
            'fund_id' => ['nullable', 'exists:funds,id'],
            'type' => [$sometimes ? 'sometimes' : 'required', 'required', 'in:tithe,offering,pledge,donation,others'],
            'amount' => [$sometimes ? 'sometimes' : 'required', 'required', 'decimal:0,2', 'min:0.01'],
            'currency_iso' => [$sometimes ? 'sometimes' : 'required', 'required', 'string', 'size:3', 'in:USD,EUR,GBP,SGD,PHP'],
            'given_at' => [$sometimes ? 'sometimes' : 'required', 'required', 'date'],
            'notes' => ['nullable', 'string'],
            'status' => ['sometimes', 'nullable', 'in:pending,approved,rejected'],
        ];
    }
}
