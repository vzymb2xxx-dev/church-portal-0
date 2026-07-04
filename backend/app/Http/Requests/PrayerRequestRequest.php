<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PrayerRequestRequest extends FormRequest
{
    private const CATEGORIES = ['health', 'family', 'financial', 'spiritual', 'work', 'other'];
    private const STATUSES   = ['active', 'answered', 'closed', 'archived'];
    private const VISIBILITY = ['church_members', 'leaders_only'];

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $sometimes = $this->isMethod('PUT');

        return [
            'title'       => [$sometimes ? 'sometimes' : 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'category'    => [$sometimes ? 'sometimes' : 'required', Rule::in(self::CATEGORIES)],
            'visibility'  => [$sometimes ? 'sometimes' : 'required', Rule::in(self::VISIBILITY)],
            'status'      => ['sometimes', Rule::in(self::STATUSES)],
            'anonymous'   => ['sometimes', 'boolean'],
        ];
    }
}
