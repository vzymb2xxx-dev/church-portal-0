<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ServiceAssignmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $sometimes = $this->isMethod('PATCH') || $this->isMethod('PUT');

        return [
            'event_id' => ['nullable', 'exists:events,id'],
            'ministry_id' => ['nullable', 'exists:ministries,id'],
            'member_id' => [$sometimes ? 'sometimes' : 'required', 'required', 'exists:members,id'],
            'role' => ['sometimes', 'string', 'max:255'],
            'status' => ['sometimes', 'string', 'in:assigned,confirmed,declined'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
