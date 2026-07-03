<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class MemberRequest extends FormRequest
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
            'phone' => [$sometimes ? 'sometimes' : 'required', 'required', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'status' => [$sometimes ? 'sometimes' : 'required', 'required', 'in:visitor,attendee,member'],
            'group_id' => ['nullable', 'exists:groups,id'],
            'leader_id' => ['nullable', 'exists:members,id'],
            'household_id' => ['nullable', 'exists:households,id'],
            'growth_stage' => [$sometimes ? 'sometimes' : 'required', 'required', 'in:new,connected,growing,serving,leader_ready'],
            'growth_stage_note' => ['nullable', 'string'],
            'church_role' => ['nullable', 'string', 'max:255'],
            'evangelism_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
