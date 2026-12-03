<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'kos_name' => ['required', 'string', 'max:150'],
            'kos_address' => ['required', 'string', 'max:500'],
            'kos_phone' => ['required', 'string', 'max:30'],
            'kos_cp_name' => ['required', 'string', 'max:100'],
            'kos_cp_phone' => ['required', 'string', 'max:30'],
            'late_fee_enabled' => ['required', 'boolean'],
            'late_fee_type' => ['required', 'string', Rule::in(['fixed_per_day', 'fixed_once', 'percent'])],
            'late_fee_amount' => ['required', 'integer', 'min:0'],
            'late_fee_grace_days' => ['required', 'integer', 'min:0', 'max:31'],
            'template_reminder_h_minus_3' => ['required', 'string', 'max:2000'],
            'template_reminder_due_date' => ['required', 'string', 'max:2000'],
            'template_reminder_h_plus_3' => ['required', 'string', 'max:2000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'kos_name.required' => 'Nama kos wajib diisi.',
            'kos_address.required' => 'Alamat kos wajib diisi.',
            'kos_phone.required' => 'Nomor telepon/WhatsApp kos wajib diisi.',
            'kos_cp_name.required' => 'Nama Contact Person wajib diisi.',
            'kos_cp_phone.required' => 'Nomor WhatsApp Contact Person wajib diisi.',
            'late_fee_amount.min' => 'Nominal denda tidak boleh negatif.',
            'late_fee_grace_days.max' => 'Masa tenggang maksimal 31 hari.',
        ];
    }
}
