<?php

namespace App\Http\Requests\Admin;

use App\Enums\RoomStatus;
use App\Enums\UserRole;
use App\Models\Room;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateRoomRequest extends FormRequest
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
        /** @var Room $room */
        $room = $this->route('room');

        return [
            'room_type_id' => ['required', 'integer', 'exists:room_types,id'],
            'code' => ['required', 'string', 'max:30', Rule::unique('rooms', 'code')->ignore($room->id)],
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
