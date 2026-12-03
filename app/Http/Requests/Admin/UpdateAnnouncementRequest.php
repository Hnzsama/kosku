<?php

namespace App\Http\Requests\Admin;

use App\Enums\AnnouncementAudience;
use App\Enums\UserRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAnnouncementRequest extends FormRequest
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
            'title' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:5000'],
            'target_audience' => ['required', Rule::enum(AnnouncementAudience::class)],
            'target_meta' => ['nullable', 'array'],
            'target_meta.floors' => ['nullable', 'array'],
            'target_meta.floors.*' => ['integer'],
            'target_meta.room_ids' => ['nullable', 'array'],
            'target_meta.room_ids.*' => ['integer', 'exists:rooms,id'],
            'is_pinned' => ['required', 'boolean'],
        ];
    }
}
