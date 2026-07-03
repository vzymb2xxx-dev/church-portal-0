<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UserRequest extends FormRequest
{
    private const ROLES = ['super_admin', 'head_pastor', 'finance_staff', 'leader', 'member', 'guest'];

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $sometimes = $this->isMethod('PATCH') || $this->isMethod('PUT');

        return [
            'name' => [$sometimes ? 'sometimes' : 'required', 'required', 'string', 'max:255'],
            'email' => [$sometimes ? 'sometimes' : 'required', 'required', 'email', 'max:255', Rule::unique('users')->ignore($this->route('user'))],
            'password' => [$sometimes ? 'sometimes' : 'required', 'required', 'string', 'min:8'],
            'role' => [$sometimes ? 'sometimes' : 'required', 'required', Rule::in(self::ROLES)],
            'is_active' => ['sometimes', 'boolean'],
            'member_id' => ['nullable', 'exists:members,id'],
        ];
    }
}
