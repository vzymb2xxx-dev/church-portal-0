<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PrayerRequestRequest extends FormRequest
{
    private const CATEGORIES = ['healing', 'family', 'employment', 'financial', 'salvation', 'counseling', 'other'];
    private const PRIORITIES = ['low', 'normal', 'urgent'];
    private const STATUSES = ['open', 'in_prayer', 'follow_up', 'closed'];

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $sometimes = $this->isMethod('PATCH') || $this->isMethod('PUT');

        return [
            'member_id' => ['nullable', 'exists:members,id'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'title' => [$sometimes ? 'sometimes' : 'required', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'category' => [$sometimes ? 'sometimes' : 'required', 'required', Rule::in(self::CATEGORIES)],
            'priority' => [$sometimes ? 'sometimes' : 'required', 'required', Rule::in(self::PRIORITIES)],
            'status' => [$sometimes ? 'sometimes' : 'required', 'required', Rule::in(self::STATUSES)],
            'is_confidential' => ['sometimes', 'boolean'],
            'is_answered' => ['sometimes', 'boolean'],
            'answered_at' => ['nullable', 'date'],
            'answer_notes' => ['nullable', 'string'],
        ];
    }
}
