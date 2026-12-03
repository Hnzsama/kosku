<?php

namespace App\Http\Requests\Admin;

use App\Enums\UserRole;
use Illuminate\Foundation\Http\FormRequest;

class CheckInRequest extends FormRequest
{
    public function authorize(): bool
    {
        return in_array($this->user()?->role, [UserRole::Owner, UserRole::Staff], true);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'lease_id' => ['nullable', 'integer', 'exists:leases,id'],
            'room_id' => ['required', 'integer', 'exists:rooms,id'],
            'tenant_id' => ['required', 'integer', 'exists:tenants,id'],
            'check_in_date' => ['required', 'date'],
            'due_day' => ['required', 'integer', 'min:1', 'max:28'],
            'end_date' => ['nullable', 'date', 'after:check_in_date'],
            'monthly_rent' => ['required', 'integer', 'min:0'],
            'deposit_amount' => ['required', 'integer', 'min:0'],
            'prorate_first_month' => ['required', 'boolean'],
        ];
    }
}
