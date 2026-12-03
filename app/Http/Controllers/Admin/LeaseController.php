<?php

namespace App\Http\Controllers\Admin;

use App\Enums\InvoiceStatus;
use App\Enums\LeaseStatus;
use App\Enums\RoomStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CheckInRequest;
use App\Http\Requests\Admin\CheckOutRequest;
use App\Http\Requests\Admin\StoreBookingRequest;
use App\Models\Lease;
use App\Models\Room;
use App\Models\Tenant;
use App\Models\User;
use App\Services\Leases\LeaseService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class LeaseController extends Controller
{
    public function __construct(protected LeaseService $leaseService) {}

    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Lease::class);

        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->toString();
        $sort = $request->string('sort')->toString();
        $direction = $request->string('direction')->toString() === 'asc' ? 'asc' : 'desc';
        $perPage = in_array($request->integer('per_page'), [10, 25, 50], true)
            ? $request->integer('per_page')
            : 10;

        $allowedSorts = ['check_in_date', 'booking_date', 'monthly_rent', 'status', 'created_at'];
        $sortColumn = in_array($sort, $allowedSorts, true) ? $sort : 'created_at';

        $leases = Lease::query()
            ->with([
                'room:id,room_type_id,code,floor,status',
                'room.roomType:id,name,base_monthly_price,deposit_amount',
                'room.inventories:id,room_id,item_name,quantity,condition',
                'tenant:id,user_id,nik',
                'tenant.user:id,name,phone,email',
                'invoices' => fn ($query) => $query
                    ->whereIn('status', [
                        InvoiceStatus::Unpaid->value,
                        InvoiceStatus::PendingPayment->value,
                        InvoiceStatus::Overdue->value,
                    ])
                    ->select(['id', 'lease_id', 'invoice_number', 'type', 'total_amount', 'paid_amount', 'due_date', 'status']),
            ])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($subQuery) use ($search): void {
                    $subQuery->whereHas('room', fn ($r) => $r->where('code', 'like', "%{$search}%"))
                        ->orWhereHas('tenant.user', fn ($u) => $u->where('name', 'like', "%{$search}%"));
                });
            })
            ->when($status !== '' && $status !== 'all', fn ($query) => $query->where('status', $status))
            ->orderBy($sortColumn, $direction)
            ->paginate($perPage)
            ->withQueryString();

        $statusCounts = Lease::query()
            ->selectRaw('status, count(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $availableRooms = Room::query()
            ->where('status', RoomStatus::Available->value)
            ->with(['roomType:id,name,base_monthly_price,deposit_amount', 'inventories:id,room_id,item_name,quantity,condition'])
            ->orderBy('code')
            ->get(['id', 'room_type_id', 'code', 'floor', 'monthly_price']);

        $tenants = Tenant::query()
            ->with('user:id,name,phone,email')
            ->get(['id', 'user_id', 'nik'])
            ->sortBy('user.name')
            ->values();

        return Inertia::render('admin/leases/index', [
            'leases' => $leases,
            'availableRooms' => $availableRooms,
            'tenants' => $tenants,
            'stats' => [
                'active' => (int) ($statusCounts[LeaseStatus::Active->value] ?? 0),
                'booked' => (int) ($statusCounts[LeaseStatus::Booked->value] ?? 0),
                'ended' => (int) ($statusCounts[LeaseStatus::Ended->value] ?? 0),
                'cancelled' => (int) ($statusCounts[LeaseStatus::Cancelled->value] ?? 0),
            ],
            'filters' => [
                'search' => $search,
                'status' => $status ?: 'all',
                'sort' => $sortColumn,
                'direction' => $direction,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function storeBooking(StoreBookingRequest $request): RedirectResponse
    {
        Gate::authorize('create', Lease::class);

        try {
            /** @var User $actor */
            $actor = $request->user();
            $this->leaseService->createBooking($request->validated(), $actor);

            return back()->with('success', 'Booking kamar berhasil dibuat beserta tagihan DP.');
        } catch (InvalidArgumentException $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function checkIn(CheckInRequest $request): RedirectResponse
    {
        Gate::authorize('create', Lease::class);

        try {
            /** @var User $actor */
            $actor = $request->user();
            $this->leaseService->checkIn($request->validated(), $actor);

            return back()->with('success', 'Proses check-in berhasil. Kamar kini berstatus Terisi.');
        } catch (InvalidArgumentException $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function checkOut(CheckOutRequest $request, Lease $lease): RedirectResponse
    {
        Gate::authorize('update', $lease);

        try {
            $this->leaseService->checkOut($lease, $request->validated());

            return back()->with('success', 'Check-out selesai. Status kamar dan deposit telah diperbarui.');
        } catch (InvalidArgumentException $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function cancel(Lease $lease): RedirectResponse
    {
        Gate::authorize('update', $lease);

        try {
            $this->leaseService->cancelBooking($lease);

            return back()->with('success', 'Booking berhasil dibatalkan dan kamar kembali tersedia.');
        } catch (InvalidArgumentException $e) {
            return back()->with('error', $e->getMessage());
        }
    }
}
