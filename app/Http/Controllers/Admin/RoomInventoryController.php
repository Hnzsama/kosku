<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreRoomInventoryRequest;
use App\Http\Requests\Admin\UpdateRoomInventoryRequest;
use App\Models\Room;
use App\Models\RoomInventory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;

class RoomInventoryController extends Controller
{
    public function store(StoreRoomInventoryRequest $request, Room $room): RedirectResponse
    {
        Gate::authorize('update', $room);

        $room->inventories()->create($request->validated());

        return back()->with('success', 'Barang inventaris berhasil ditambahkan.');
    }

    public function update(UpdateRoomInventoryRequest $request, Room $room, RoomInventory $inventory): RedirectResponse
    {
        Gate::authorize('update', $room);

        abort_unless($inventory->room_id === $room->id, 404);

        $inventory->update($request->validated());

        return back()->with('success', 'Kondisi inventaris berhasil diperbarui.');
    }

    public function destroy(Room $room, RoomInventory $inventory): RedirectResponse
    {
        Gate::authorize('update', $room);

        abort_unless($inventory->room_id === $room->id, 404);

        $inventory->delete();

        return back()->with('success', 'Barang inventaris berhasil dihapus.');
    }
}
