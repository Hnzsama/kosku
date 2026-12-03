<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreRoomTypeRequest;
use App\Http\Requests\Admin\UpdateRoomTypeRequest;
use App\Models\RoomType;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class RoomTypeController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', RoomType::class);

        $search = $request->string('search')->trim()->toString();
        $roomFilter = $request->string('room_filter')->toString();
        $sort = $request->string('sort')->toString();
        $direction = $request->string('direction')->toString() === 'desc' ? 'desc' : 'asc';
        $perPage = in_array($request->integer('per_page'), [10, 25, 50], true)
            ? $request->integer('per_page')
            : 10;

        $allowedSorts = ['name', 'base_monthly_price', 'deposit_amount', 'rooms_count'];
        $sortColumn = in_array($sort, $allowedSorts, true) ? $sort : 'name';

        $roomTypes = RoomType::query()
            ->withCount('rooms')
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($subQuery) use ($search): void {
                    $subQuery->where('name', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%");
                });
            })
            ->when($roomFilter === 'with_rooms', fn ($query) => $query->has('rooms'))
            ->when($roomFilter === 'empty', fn ($query) => $query->doesntHave('rooms'))
            ->orderBy($sortColumn, $direction)
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('admin/room-types/index', [
            'roomTypes' => $roomTypes,
            'filters' => [
                'search' => $search,
                'room_filter' => $roomFilter ?: 'all',
                'sort' => $sortColumn,
                'direction' => $direction,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function store(StoreRoomTypeRequest $request): RedirectResponse
    {
        Gate::authorize('create', RoomType::class);

        RoomType::query()->create([
            ...$request->validated(),
            'facilities' => array_values(array_filter($request->input('facilities', []))),
        ]);

        return back()->with('success', 'Tipe kamar berhasil ditambahkan.');
    }

    public function update(UpdateRoomTypeRequest $request, RoomType $roomType): RedirectResponse
    {
        Gate::authorize('update', $roomType);

        $roomType->update([
            ...$request->validated(),
            'facilities' => array_values(array_filter($request->input('facilities', []))),
        ]);

        return back()->with('success', 'Tipe kamar berhasil diperbarui.');
    }

    public function destroy(RoomType $roomType): RedirectResponse
    {
        Gate::authorize('delete', $roomType);

        if ($roomType->rooms()->exists()) {
            return back()->with('error', 'Tipe kamar tidak dapat dihapus karena masih memiliki unit kamar.');
        }

        $roomType->delete();

        return back()->with('success', 'Tipe kamar berhasil dihapus.');
    }
}
