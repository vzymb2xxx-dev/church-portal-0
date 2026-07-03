<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class EventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'date' => ['required', 'date'],
            'type' => ['sometimes', 'string', 'in:worship,cell_group,encounter,outreach,retreat,prayer,seminar,other'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
