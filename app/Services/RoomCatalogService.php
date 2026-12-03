<?php

namespace App\Services;

use App\Enums\RoomStatus;
use App\Models\Room;
use App\Models\RoomType;
use App\Models\Setting;

class RoomCatalogService
{
    /**
     * @return array<int, array<string, mixed>>
     */
    public function roomTypes(): array
    {
        return RoomType::query()
            ->withCount([
                'rooms as total_rooms',
                'rooms as available_rooms' => fn ($q) => $q->where('status', RoomStatus::Available),
            ])
            ->orderBy('base_monthly_price')
            ->get()
            ->map(fn (RoomType $type): array => [
                'id' => $type->id,
                'name' => $type->name,
                'description' => $type->description,
                'base_monthly_price' => $type->base_monthly_price,
                'deposit_amount' => $type->deposit_amount,
                'facilities' => $type->facilities ?? [],
                'available_rooms' => (int) $type->getAttribute('available_rooms'),
                'total_rooms' => (int) $type->getAttribute('total_rooms'),
            ])
            ->values()
            ->all();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function rooms(): array
    {
        return Room::query()
            ->with(['roomType', 'images', 'inventories'])
            ->orderBy('floor')
            ->orderBy('code')
            ->get()
            ->map(fn (Room $room): array => [
                'id' => $room->id,
                'code' => $room->code,
                'floor' => $room->floor,
                'status' => $room->status->value,
                'room_type_id' => $room->room_type_id,
                'room_type_name' => $room->roomType->name,
                'room_type_description' => $room->roomType->description,
                'monthly_price' => $room->monthly_price ?? $room->roomType->base_monthly_price,
                'deposit_amount' => $room->roomType->deposit_amount,
                'facilities' => $room->roomType->facilities ?? [],
                'inventories' => $room->inventories->map(fn ($inv): array => [
                    'id' => $inv->id,
                    'item_name' => $inv->item_name,
                    'quantity' => $inv->quantity,
                    'condition' => $inv->condition->value,
                ])->values()->all(),
                'notes' => $room->notes,
                'images' => $room->images->map(fn ($img): array => [
                    'id' => $img->id,
                    'url' => $img->url,
                ])->values()->all(),
            ])
            ->values()
            ->all();
    }

    /**
     * @return array{name: string, phone: string, whatsapp_number: string}
     */
    public function contactPerson(): array
    {
        $name = (string) Setting::getValue('kos_cp_name', 'Pengelola KosKu');
        $phone = (string) Setting::getValue('kos_cp_phone', (string) Setting::getValue('kos_phone', ''));
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if (str_starts_with($digits, '0')) {
            $digits = '62'.substr($digits, 1);
        }

        return [
            'name' => $name,
            'phone' => $phone,
            'whatsapp_number' => $digits,
        ];
    }

    /**
     * @return array{name: string, address: string}
     */
    public function kosInfo(): array
    {
        return [
            'name' => (string) Setting::getValue('kos_name', 'KosKu Residence'),
            'address' => (string) Setting::getValue('kos_address', ''),
        ];
    }
}
