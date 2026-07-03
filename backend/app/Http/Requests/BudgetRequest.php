<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BudgetRequest extends FormRequest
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
            'department' => ['nullable', 'string', 'max:255'],
            'period' => [$sometimes ? 'sometimes' : 'required', 'required', 'string', 'max:255'],
            'allocated_amount' => [$sometimes ? 'sometimes' : 'required', 'required', 'numeric', 'min:0'],
            'currency_iso' => ['sometimes', 'string', 'size:3'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
