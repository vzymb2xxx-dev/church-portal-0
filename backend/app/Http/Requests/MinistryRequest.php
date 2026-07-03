<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class MinistryRequest extends FormRequest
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
            'description' => ['nullable', 'string'],
        ];
    }
}
