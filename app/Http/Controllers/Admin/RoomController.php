<?php

namespace App\Http\Controllers\Admin;

use App\Enums\LeaseStatus;
use App\Enums\RoomStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreRoomRequest;
use App\Http\Requests\Admin\UpdateRoomRequest;
use App\Models\Room;
use App\Models\RoomType;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class RoomController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Room::class);

        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->toString();
        $floor = $request->string('floor')->toString();
        $roomTypeId = $request->string('room_type_id')->toString();
        $sort = $request->string('sort')->toString();
        $direction = $request->string('direction')->toString() === 'desc' ? 'desc' : 'asc';
        $perPage = in_array($request->integer('per_page'), [12, 24, 48, 100], true)
            ? $request->integer('per_page')
            : 12;

        $allowedSorts = ['code', 'floor', 'status', 'monthly_price'];
        $sortColumn = in_array($sort, $allowedSorts, true) ? $sort : 'code';

        $rooms = Room::query()
            ->with([
                'roomType:id,name,base_monthly_price,deposit_amount',
                'inventories:id,room_id,item_name,quantity,condition,notes',
                'images:id,room_id,path,sort_order',
                'leases' => fn ($query) => $query
                    ->whereIn('status', [LeaseStatus::Active->value, LeaseStatus::Booked->value])
                    ->with('tenant.user:id,name,phone'),
            ])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($subQuery) use ($search): void {
                    $subQuery->where('code', 'like', "%{$search}%")
                        ->orWhere('notes', 'like', "%{$search}%")
                        ->orWhereHas('roomType', fn ($rt) => $rt->where('name', 'like', "%{$search}%"));
                });
            })
            ->when($status !== '' && $status !== 'all', fn ($query) => $query->where('status', $status))
            ->when($floor !== '' && $floor !== 'all', fn ($query) => $query->where('floor', (int) $floor))
            ->when($roomTypeId !== '' && $roomTypeId !== 'all', fn ($query) => $query->where('room_type_id', (int) $roomTypeId))
            ->orderBy($sortColumn, $direction)
            ->paginate($perPage)
            ->withQueryString();

        $statusCounts = Room::query()
            ->selectRaw('status, count(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        return Inertia::render('admin/rooms/index', [
            'rooms' => $rooms,
            'roomTypes' => RoomType::query()
                ->orderBy('name')
                ->get(['id', 'name', 'base_monthly_price']),
            'floors' => Room::query()
                ->select('floor')
                ->distinct()
                ->orderBy('floor')
                ->pluck('floor'),
            'stats' => [
                'total' => (int) $statusCounts->sum(),
                'available' => (int) ($statusCounts[RoomStatus::Available->value] ?? 0),
                'occupied' => (int) ($statusCounts[RoomStatus::Occupied->value] ?? 0),
                'booked' => (int) ($statusCounts[RoomStatus::Booked->value] ?? 0),
                'maintenance' => (int) ($statusCounts[RoomStatus::Maintenance->value] ?? 0),
            ],
            'filters' => [
                'search' => $search,
                'status' => $status ?: 'all',
                'floor' => $floor ?: 'all',
                'room_type_id' => $roomTypeId ?: 'all',
                'sort' => $sortColumn,
                'direction' => $direction,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function store(StoreRoomRequest $request): RedirectResponse
    {
        Gate::authorize('create', Room::class);

        Room::query()->create($request->validated());

        return back()->with('success', 'Unit kamar berhasil ditambahkan.');
    }

    public function update(UpdateRoomRequest $request, Room $room): RedirectResponse
    {
        Gate::authorize('update', $room);

        $newStatus = RoomStatus::from($request->string('status')->toString());
        $hasActiveLease = $room->leases()
            ->whereIn('status', [LeaseStatus::Active->value, LeaseStatus::Booked->value])
            ->exists();

        if ($hasActiveLease && $newStatus !== $room->status) {
            return back()->with('error', 'Status kamar yang sedang ditempati/dibooking hanya dapat diubah melalui proses Check-out atau Batal Booking.');
        }

        $room->update($request->validated());

        return back()->with('success', 'Data unit kamar berhasil diperbarui.');
    }

    public function destroy(Room $room): RedirectResponse
    {
        Gate::authorize('delete', $room);

        if ($room->leases()->exists()) {
            return back()->with('error', 'Kamar tidak dapat dihapus karena sudah memiliki riwayat kontrak.');
        }

        $room->delete();

        return back()->with('success', 'Unit kamar berhasil dihapus.');
    }
}
