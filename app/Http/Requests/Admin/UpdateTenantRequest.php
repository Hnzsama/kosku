<?php

namespace App\Http\Requests\Admin;

use App\Enums\UserRole;
use App\Models\Tenant;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTenantRequest extends FormRequest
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
        /** @var Tenant $tenant */
        $tenant = $this->route('tenant');

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($tenant->user_id)],
            'phone' => ['required', 'string', 'max:25'],
            'is_active' => ['required', 'boolean'],
            'nik' => ['nullable', 'string', 'max:20', Rule::unique('tenants', 'nik')->ignore($tenant->id)],
            'occupation' => ['nullable', 'string', 'max:100'],
            'emergency_contact_name' => ['nullable', 'string', 'max:255'],
            'emergency_contact_phone' => ['nullable', 'string', 'max:25'],
            'id_card' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Nama lengkap penghuni wajib diisi.',
            'email.required' => 'Email wajib diisi.',
            'email.unique' => 'Email sudah terdaftar.',
            'phone.required' => 'Nomor HP/WhatsApp wajib diisi.',
            'nik.unique' => 'NIK sudah terdaftar pada penghuni lain.',
            'id_card.mimes' => 'Foto KTP harus berformat JPG, PNG, atau WebP.',
            'id_card.max' => 'Ukuran foto KTP maksimal 5 MB.',
        ];
    }
}
