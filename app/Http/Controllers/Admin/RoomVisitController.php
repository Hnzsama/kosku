<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Enums\VisitStatus;
use App\Http\Controllers\Controller;
use App\Models\RoomVisit;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class RoomVisitController extends Controller
{
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->role === UserRole::Owner || $user->can('leases.view'), 403);

        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->toString() ?: 'all';
        $perPage = in_array($request->integer('per_page'), [10, 25, 50], true)
            ? $request->integer('per_page')
            : 10;

        $visits = RoomVisit::query()
            ->with(['room:id,code,floor', 'user:id,name,email,phone', 'handledBy:id,name'])
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sub) use ($search): void {
                    $sub->whereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%")->orWhere('phone', 'like', "%{$search}%"))
                        ->orWhereHas('room', fn ($r) => $r->where('code', 'like', "%{$search}%"));
                });
            })
            ->when($status !== 'all', fn ($q) => $q->where('status', $status))
            ->orderByRaw('CASE WHEN status = ? THEN 0 ELSE 1 END', [VisitStatus::Pending->value])
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        $stats = [
            'all' => RoomVisit::query()->count(),
            'pending' => RoomVisit::query()->where('status', VisitStatus::Pending)->count(),
            'approved' => RoomVisit::query()->where('status', VisitStatus::Approved)->count(),
            'rescheduled' => RoomVisit::query()->where('status', VisitStatus::Rescheduled)->count(),
            'rejected' => RoomVisit::query()->where('status', VisitStatus::Rejected)->count(),
        ];

        return Inertia::render('admin/visits/index', [
            'visits' => $visits,
            'stats' => $stats,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function respond(Request $request, RoomVisit $visit): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->role === UserRole::Owner || $user->can('leases.update'), 403);

        $validated = $request->validate([
            'status' => ['required', Rule::in([
                VisitStatus::Approved->value,
                VisitStatus::Rescheduled->value,
                VisitStatus::Rejected->value,
                VisitStatus::Completed->value,
            ])],
            'admin_notes' => [
                Rule::requiredIf(fn () => in_array($request->input('status'), [
                    VisitStatus::Rescheduled->value,
                    VisitStatus::Rejected->value,
                ], true)),
                'nullable',
                'string',
                'max:1000',
            ],
            'rescheduled_date' => [
                Rule::requiredIf(fn () => $request->input('status') === VisitStatus::Rescheduled->value),
                'nullable',
                'date',
                'after_or_equal:today',
            ],
            'rescheduled_time' => [
                Rule::requiredIf(fn () => $request->input('status') === VisitStatus::Rescheduled->value),
                'nullable',
                'string',
                'max:20',
            ],
        ], [
            'admin_notes.required' => 'Alasan wajib diisi jika menolak atau menunda jadwal kunjungan.',
            'rescheduled_date.required' => 'Tanggal estimasi jadwal ulang wajib diisi.',
            'rescheduled_time.required' => 'Jam estimasi jadwal ulang wajib diisi.',
        ]);

        $visit->update([
            'status' => $validated['status'],
            'admin_notes' => $validated['admin_notes'] ?? null,
            'rescheduled_date' => $validated['status'] === VisitStatus::Rescheduled->value
                ? $validated['rescheduled_date']
                : null,
            'rescheduled_time' => $validated['status'] === VisitStatus::Rescheduled->value
                ? $validated['rescheduled_time']
                : null,
            'handled_by' => $user->id,
        ]);

        return back()->with('success', 'Status kunjungan berhasil diperbarui.');
    }
}
