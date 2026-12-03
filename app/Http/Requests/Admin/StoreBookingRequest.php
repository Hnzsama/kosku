<?php

namespace App\Http\Requests\Admin;

use App\Enums\UserRole;
use Illuminate\Foundation\Http\FormRequest;

class StoreBookingRequest extends FormRequest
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
            'room_id' => ['required', 'integer', 'exists:rooms,id'],
            'tenant_id' => ['required', 'integer', 'exists:tenants,id'],
            'booking_date' => ['required', 'date'],
            'check_in_date' => ['required', 'date', 'after_or_equal:booking_date'],
            'due_day' => ['required', 'integer', 'min:1', 'max:28'],
            'monthly_rent' => ['required', 'integer', 'min:0'],
            'deposit_amount' => ['required', 'integer', 'min:0'],
            'dp_amount' => ['required', 'integer', 'min:0'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'room_id.required' => 'Kamar wajib dipilih.',
            'tenant_id.required' => 'Penghuni wajib dipilih.',
            'check_in_date.after_or_equal' => 'Rencana tanggal check-in tidak boleh sebelum tanggal booking.',
        ];
    }
}
