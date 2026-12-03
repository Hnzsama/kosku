<?php

namespace App\Http\Requests\Admin;

use App\Enums\RoomStatus;
use App\Enums\UserRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CheckOutRequest extends FormRequest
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
            'end_date' => ['required', 'date'],
            'deposit_deduction' => ['required', 'integer', 'min:0'],
            'deposit_notes' => ['nullable', 'string', 'max:1000'],
            'room_status_after' => ['required', Rule::in([RoomStatus::Available->value, RoomStatus::Maintenance->value])],
            'check_out_inventory_snapshot' => ['nullable', 'array'],
        ];
    }
}
