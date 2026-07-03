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
        $sometimes = $this->isMethod('PATCH') || $this->isMethod('PUT');

        return [
            'name' => [$sometimes ? 'sometimes' : 'required', 'required', 'string', 'max:255'],
            'date' => [$sometimes ? 'sometimes' : 'required', 'required', 'date'],
            'type' => ['sometimes', 'string', 'in:worship,cell_group,encounter,outreach,retreat,prayer,seminar,other'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
