<?php

namespace App\Http\Controllers\Admin;

use App\Enums\NotificationStatus;
use App\Http\Controllers\Controller;
use App\Models\NotificationLog;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class NotificationLogController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', NotificationLog::class);

        $search = $request->string('search')->trim()->toString();
        $channel = $request->string('channel')->toString();
        $status = $request->string('status')->toString();
        $datePreset = $request->string('date_preset')->toString() ?: 'all';
        $dateFrom = $request->string('date_from')->toString();
        $dateTo = $request->string('date_to')->toString();
        $sort = $request->string('sort')->toString();
        $direction = $request->string('direction')->toString() === 'asc' ? 'asc' : 'desc';
        $perPage = in_array($request->integer('per_page'), [10, 25, 50], true)
            ? $request->integer('per_page')
            : 10;

        $now = CarbonImmutable::now('Asia/Jakarta');
        [$resolvedFrom, $resolvedTo] = match ($datePreset) {
            'today' => [$now->toDateString(), $now->toDateString()],
            'week' => [$now->startOfWeek()->toDateString(), $now->endOfWeek()->toDateString()],
            'month' => [$now->startOfMonth()->toDateString(), $now->endOfMonth()->toDateString()],
            'year' => [$now->startOfYear()->toDateString(), $now->endOfYear()->toDateString()],
            'custom' => [$dateFrom !== '' ? $dateFrom : null, $dateTo !== '' ? $dateTo : ($dateFrom !== '' ? $dateFrom : null)],
            default => [null, null],
        };

        $allowedSorts = ['created_at', 'sent_at', 'status', 'channel'];
        $sortColumn = in_array($sort, $allowedSorts, true) ? $sort : 'created_at';

        $logs = NotificationLog::query()
            ->with([
                'tenant:id,user_id',
                'tenant.user:id,name',
                'invoice:id,invoice_number',
            ])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($subQuery) use ($search): void {
                    $subQuery->where('recipient', 'like', "%{$search}%")
                        ->orWhere('template_key', 'like', "%{$search}%")
                        ->orWhereHas('tenant.user', fn ($u) => $u->where('name', 'like', "%{$search}%"))
                        ->orWhereHas('invoice', fn ($i) => $i->where('invoice_number', 'like', "%{$search}%"));
                });
            })
            ->when($channel !== '' && $channel !== 'all', fn ($query) => $query->where('channel', $channel))
            ->when($status !== '' && $status !== 'all', fn ($query) => $query->where('status', $status))
            ->when($resolvedFrom !== null, fn ($query) => $query->whereDate('created_at', '>=', $resolvedFrom))
            ->when($resolvedTo !== null, fn ($query) => $query->whereDate('created_at', '<=', $resolvedTo))
            ->orderBy($sortColumn, $direction)
            ->paginate($perPage)
            ->withQueryString();

        $statusCounts = NotificationLog::query()
            ->selectRaw('status, count(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        return Inertia::render('admin/notifications/logs', [
            'logs' => $logs,
            'stats' => [
                'total' => (int) $statusCounts->sum(),
                'sent' => (int) ($statusCounts[NotificationStatus::Sent->value] ?? 0),
                'queued' => (int) ($statusCounts[NotificationStatus::Queued->value] ?? 0),
                'failed' => (int) ($statusCounts[NotificationStatus::Failed->value] ?? 0),
            ],
            'filters' => [
                'search' => $search,
                'channel' => $channel ?: 'all',
                'status' => $status ?: 'all',
                'date_preset' => $datePreset,
                'date_from' => $dateFrom ?: null,
                'date_to' => $dateTo ?: null,
                'sort' => $sortColumn,
                'direction' => $direction,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function retry(NotificationLog $notificationLog): RedirectResponse
    {
        Gate::authorize('retry', $notificationLog);

        if ($notificationLog->status !== NotificationStatus::Failed) {
            return back()->with('error', 'Hanya notifikasi berstatus gagal yang dapat diulang.');
        }

        $notificationLog->update([
            'status' => NotificationStatus::Queued,
            'error_message' => null,
        ]);

        return back()->with('success', 'Notifikasi dimasukkan kembali ke antrean pengiriman.');
    }
}
