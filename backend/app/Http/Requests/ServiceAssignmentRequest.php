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
        return [
            'event_id' => ['nullable', 'exists:events,id'],
            'ministry_id' => ['nullable', 'exists:ministries,id'],
            'member_id' => ['required', 'exists:members,id'],
            'role' => ['sometimes', 'string', 'max:255'],
            'status' => ['sometimes', 'string', 'in:assigned,confirmed,declined'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
