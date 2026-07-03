<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class FundRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $sometimes = $this->isMethod('PATCH') || $this->isMethod('PUT');

        return [
            'name' => [$sometimes ? 'sometimes' : 'required', 'required', 'string', 'max:255'],
            'purpose' => [$sometimes ? 'sometimes' : 'required', 'required', 'string', 'max:255'],
            'target_amount' => ['nullable', 'numeric', 'min:0'],
            'currency_iso' => ['sometimes', 'string', 'size:3'],
            'active' => ['sometimes', 'boolean'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
