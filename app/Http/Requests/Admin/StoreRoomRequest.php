<?php

namespace App\Http\Requests\Admin;

use App\Enums\RoomStatus;
use App\Enums\UserRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRoomRequest extends FormRequest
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
        return [
            'room_type_id' => ['required', 'integer', 'exists:room_types,id'],
            'code' => ['required', 'string', 'max:30', 'unique:rooms,code'],
            'floor' => ['required', 'integer', 'min:1', 'max:50'],
            'monthly_price' => ['nullable', 'integer', 'min:0'],
            'status' => ['required', Rule::enum(RoomStatus::class)],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'room_type_id.required' => 'Tipe kamar wajib dipilih.',
            'code.required' => 'Kode kamar wajib diisi.',
            'code.unique' => 'Kode kamar sudah digunakan.',
            'floor.required' => 'Lantai kamar wajib diisi.',
        ];
    }
}
