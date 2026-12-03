<?php

namespace App\Http\Requests\Admin;

use App\Enums\UserRole;
use App\Models\RoomType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateRoomTypeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === UserRole::Owner;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var RoomType $roomType */
        $roomType = $this->route('room_type');

        return [
            'name' => ['required', 'string', 'max:100', Rule::unique('room_types', 'name')->ignore($roomType->id)],
            'description' => ['nullable', 'string', 'max:1000'],
            'base_monthly_price' => ['required', 'integer', 'min:0'],
            'deposit_amount' => ['required', 'integer', 'min:0'],
            'facilities' => ['nullable', 'array'],
            'facilities.*' => ['string', 'max:100'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Nama tipe kamar wajib diisi.',
            'name.unique' => 'Nama tipe kamar sudah digunakan.',
            'base_monthly_price.required' => 'Harga sewa bulanan wajib diisi.',
            'base_monthly_price.integer' => 'Harga sewa harus berupa angka.',
            'deposit_amount.required' => 'Nominal deposit wajib diisi.',
            'deposit_amount.integer' => 'Nominal deposit harus berupa angka.',
        ];
    }
}
