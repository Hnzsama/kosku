<?php

namespace App\Http\Controllers\Admin;

use App\Enums\LeaseStatus;
use App\Enums\TicketStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreTicketRequest;
use App\Http\Requests\Admin\UpdateTicketRequest;
use App\Models\Lease;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TicketController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Ticket::class);

        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->toString();
        $priority = $request->string('priority')->toString();
        $category = $request->string('category')->toString();
        $sort = $request->string('sort')->toString();
        $direction = $request->string('direction')->toString() === 'asc' ? 'asc' : 'desc';
        $perPage = in_array($request->integer('per_page'), [10, 25, 50], true)
            ? $request->integer('per_page')
            : 10;

        $allowedSorts = ['created_at', 'priority', 'status'];
        $sortColumn = in_array($sort, $allowedSorts, true) ? $sort : 'created_at';

        $tickets = Ticket::query()
            ->with([
                'room:id,code,floor',
                'tenant:id,user_id',
                'tenant.user:id,name,phone',
                'assignedTo:id,name',
                'expenses:id,ticket_id,title,amount,expense_date',
            ])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($subQuery) use ($search): void {
                    $subQuery->where('ticket_number', 'like', "%{$search}%")
                        ->orWhere('title', 'like', "%{$search}%")
                        ->orWhereHas('room', fn ($r) => $r->where('code', 'like', "%{$search}%"))
                        ->orWhereHas('tenant.user', fn ($u) => $u->where('name', 'like', "%{$search}%"));
                });
            })
            ->when($status !== '' && $status !== 'all', fn ($query) => $query->where('status', $status))
            ->when($priority !== '' && $priority !== 'all', fn ($query) => $query->where('priority', $priority))
            ->when($category !== '' && $category !== 'all', fn ($query) => $query->where('category', $category))
            ->orderBy($sortColumn, $direction)
            ->paginate($perPage)
            ->withQueryString();

        $statusCounts = Ticket::query()
            ->selectRaw('status, count(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $activeLeases = Lease::query()
            ->with(['room:id,code', 'tenant:id,user_id', 'tenant.user:id,name'])
            ->where('status', LeaseStatus::Active->value)
            ->get(['id', 'room_id', 'tenant_id']);

        $staffUsers = User::query()
            ->whereIn('role', [UserRole::Owner->value, UserRole::Staff->value])
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'role']);

        return Inertia::render('admin/tickets/index', [
            'tickets' => $tickets,
            'activeLeases' => $activeLeases,
            'staffUsers' => $staffUsers,
            'stats' => [
                'open' => (int) ($statusCounts[TicketStatus::Open->value] ?? 0),
                'in_progress' => (int) ($statusCounts[TicketStatus::InProgress->value] ?? 0),
                'resolved' => (int) ($statusCounts[TicketStatus::Resolved->value] ?? 0),
                'closed' => (int) ($statusCounts[TicketStatus::Closed->value] ?? 0),
            ],
            'filters' => [
                'search' => $search,
                'status' => $status ?: 'all',
                'priority' => $priority ?: 'all',
                'category' => $category ?: 'all',
                'sort' => $sortColumn,
                'direction' => $direction,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function store(StoreTicketRequest $request): RedirectResponse
    {
        Gate::authorize('create', Ticket::class);

        /** @var Lease $lease */
        $lease = Lease::query()->findOrFail($request->integer('lease_id'));

        $paths = [];
        if ($request->hasFile('attachments')) {
            foreach ($request->file('attachments') as $file) {
                $paths[] = $file->store('tickets', 'local');
            }
        }

        $prefix = 'TKT-'.now()->format('Ym').'-';
        $latest = Ticket::query()->where('ticket_number', 'like', "{$prefix}%")->orderByDesc('id')->value('ticket_number');
        $seq = (is_string($latest) && preg_match('/(\d+)$/', $latest, $m)) ? ((int) $m[1]) + 1 : 1;
        $ticketNumber = $prefix.str_pad((string) $seq, 4, '0', STR_PAD_LEFT);

        Ticket::query()->create([
            'ticket_number' => $ticketNumber,
            'room_id' => $lease->room_id,
            'tenant_id' => $lease->tenant_id,
            'category' => $request->string('category')->toString(),
            'priority' => $request->string('priority')->toString(),
            'title' => $request->string('title')->toString(),
            'description' => $request->string('description')->toString(),
            'attachment_paths' => $paths,
            'status' => TicketStatus::Open,
        ]);

        return back()->with('success', 'Tiket komplain berhasil dibuat.');
    }

    public function update(UpdateTicketRequest $request, Ticket $ticket): RedirectResponse
    {
        Gate::authorize('update', $ticket);

        $newStatus = TicketStatus::from($request->string('status')->toString());

        $ticket->update([
            'status' => $newStatus,
            'priority' => $request->string('priority')->toString(),
            'assigned_to' => $request->input('assigned_to'),
            'resolution_notes' => $request->input('resolution_notes'),
            'resolved_at' => $newStatus === TicketStatus::Resolved && $ticket->resolved_at === null
                ? now()
                : $ticket->resolved_at,
        ]);

        return back()->with('success', 'Status tiket berhasil diperbarui.');
    }

    public function destroy(Ticket $ticket): RedirectResponse
    {
        Gate::authorize('delete', $ticket);

        foreach ($ticket->attachment_paths ?? [] as $path) {
            if (Storage::disk('local')->exists($path)) {
                Storage::disk('local')->delete($path);
            }
        }

        $ticket->delete();

        return back()->with('success', 'Tiket komplain berhasil dihapus.');
    }

    public function attachment(Ticket $ticket, int $index): StreamedResponse
    {
        Gate::authorize('view', $ticket);

        $paths = $ticket->attachment_paths ?? [];
        $path = $paths[$index] ?? null;

        abort_unless(
            is_string($path) && Storage::disk('local')->exists($path),
            404,
        );

        return Storage::disk('local')->response($path);
    }
}
