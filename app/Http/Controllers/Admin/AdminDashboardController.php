<?php

namespace App\Http\Controllers\Admin;

use App\Enums\InvoiceStatus;
use App\Enums\LeaseStatus;
use App\Enums\NotificationStatus;
use App\Enums\PaymentStatus;
use App\Enums\RoomStatus;
use App\Enums\TicketStatus;
use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\NotificationLog;
use App\Models\Payment;
use App\Models\Room;
use App\Models\RoomType;
use App\Models\Ticket;
use Carbon\CarbonImmutable;
use Inertia\Inertia;
use Inertia\Response;

class AdminDashboardController extends Controller
{
    public function __invoke(): Response
    {
        $now = CarbonImmutable::now('Asia/Jakarta');
        $monthStart = $now->startOfMonth()->toDateString();
        $monthEnd = $now->endOfMonth()->toDateString();

        $totalRooms = Room::query()->count();
        $occupiedRooms = Room::query()->where('status', RoomStatus::Occupied)->count();
        $availableRooms = Room::query()->where('status', RoomStatus::Available)->count();
        $bookedRooms = Room::query()->where('status', RoomStatus::Booked)->count();
        $maintenanceRooms = Room::query()->where('status', RoomStatus::Maintenance)->count();
        $occupancyRate = $totalRooms > 0
            ? (int) round(($occupiedRooms / $totalRooms) * 100)
            : 0;

        $activeLeases = Lease::query()->where('status', LeaseStatus::Active)->count();
        $upcomingBookings = Lease::query()->where('status', LeaseStatus::Booked)->count();

        $incomeThisMonth = (int) Payment::query()
            ->where('status', PaymentStatus::Settlement)
            ->whereRaw('DATE(COALESCE(paid_at, created_at)) >= ?', [$monthStart])
            ->whereRaw('DATE(COALESCE(paid_at, created_at)) <= ?', [$monthEnd])
            ->sum('amount');

        $expenseThisMonth = (int) Expense::query()
            ->whereDate('expense_date', '>=', $monthStart)
            ->whereDate('expense_date', '<=', $monthEnd)
            ->sum('amount');

        $unpaidQuery = Invoice::query()->whereIn('status', [
            InvoiceStatus::Unpaid,
            InvoiceStatus::PendingPayment,
            InvoiceStatus::Overdue,
        ]);
        $unpaidInvoicesCount = (clone $unpaidQuery)->count();
        $unpaidInvoicesAmount = (int) (clone $unpaidQuery)->sum('total_amount');

        $overdueQuery = Invoice::query()->where('status', InvoiceStatus::Overdue);
        $overdueInvoicesCount = (clone $overdueQuery)->count();
        $overdueInvoicesAmount = (int) (clone $overdueQuery)->sum('total_amount');

        $openTicketsCount = Ticket::query()->where('status', TicketStatus::Open)->count();
        $inProgressTicketsCount = Ticket::query()->where('status', TicketStatus::InProgress)->count();
        $failedNotificationsCount = NotificationLog::query()->where('status', NotificationStatus::Failed)->count();
        $activeAnnouncementsCount = Announcement::query()->whereNotNull('published_at')->count();

        $cashFlowTrend = $this->buildSixMonthTrend($now);

        $invoiceBreakdown = [
            [
                'status' => 'paid',
                'label' => 'Lunas',
                'count' => Invoice::query()->where('status', InvoiceStatus::Paid)->count(),
                'amount' => (int) Invoice::query()->where('status', InvoiceStatus::Paid)->sum('total_amount'),
            ],
            [
                'status' => 'unpaid',
                'label' => 'Belum Lunas',
                'count' => Invoice::query()->whereIn('status', [InvoiceStatus::Unpaid, InvoiceStatus::PendingPayment])->count(),
                'amount' => (int) Invoice::query()->whereIn('status', [InvoiceStatus::Unpaid, InvoiceStatus::PendingPayment])->sum('total_amount'),
            ],
            [
                'status' => 'overdue',
                'label' => 'Jatuh Tempo',
                'count' => $overdueInvoicesCount,
                'amount' => $overdueInvoicesAmount,
            ],
        ];

        $roomTypeOccupancy = RoomType::query()
            ->withCount([
                'rooms as total_rooms',
                'rooms as occupied_rooms' => fn ($q) => $q->where('status', RoomStatus::Occupied),
            ])
            ->orderBy('name')
            ->get()
            ->map(fn (RoomType $type): array => [
                'name' => $type->name,
                'occupied' => (int) $type->getAttribute('occupied_rooms'),
                'available' => max(0, (int) $type->getAttribute('total_rooms') - (int) $type->getAttribute('occupied_rooms')),
                'total' => (int) $type->getAttribute('total_rooms'),
            ])
            ->values();

        $overdueInvoices = Invoice::query()
            ->with(['tenant.user:id,name', 'lease.room:id,code'])
            ->whereIn('status', [InvoiceStatus::Overdue, InvoiceStatus::Unpaid, InvoiceStatus::PendingPayment])
            ->orderByRaw('CASE WHEN status = ? THEN 0 ELSE 1 END', [InvoiceStatus::Overdue->value])
            ->orderBy('due_date')
            ->limit(5)
            ->get()
            ->map(fn (Invoice $invoice): array => [
                'id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'tenant_name' => $invoice->tenant?->user->name ?? '-',
                'room_code' => $invoice->lease?->room->code ?? '-',
                'due_date' => $invoice->due_date->toDateString(),
                'total_amount' => $invoice->total_amount,
                'status' => $invoice->status->value,
            ]);

        $recentPayments = Payment::query()
            ->with(['invoice.tenant.user:id,name', 'invoice.lease.room:id,code'])
            ->where('status', PaymentStatus::Settlement)
            ->orderByDesc('paid_at')
            ->orderByDesc('id')
            ->limit(5)
            ->get()
            ->map(fn (Payment $payment): array => [
                'id' => $payment->id,
                'invoice_number' => $payment->invoice->invoice_number ?? '-',
                'tenant_name' => $payment->invoice?->tenant?->user->name ?? '-',
                'room_code' => $payment->invoice?->lease?->room->code ?? '-',
                'method' => $payment->method->value,
                'amount' => $payment->amount,
                'paid_at' => ($payment->paid_at ?? $payment->created_at)?->toIso8601String(),
            ]);

        $openTickets = Ticket::query()
            ->with(['room:id,code', 'tenant.user:id,name'])
            ->whereIn('status', [TicketStatus::Open, TicketStatus::InProgress])
            ->orderByDesc('created_at')
            ->limit(5)
            ->get()
            ->map(fn (Ticket $ticket): array => [
                'id' => $ticket->id,
                'ticket_number' => $ticket->ticket_number,
                'title' => $ticket->title,
                'room_code' => $ticket->room->code ?? '-',
                'tenant_name' => $ticket->tenant?->user->name ?? 'Internal',
                'priority' => $ticket->priority->value,
                'status' => $ticket->status->value,
                'created_at' => $ticket->created_at?->toIso8601String(),
            ]);

        $announcements = Announcement::query()
            ->whereNotNull('published_at')
            ->orderByDesc('is_pinned')
            ->orderByDesc('published_at')
            ->limit(3)
            ->get(['id', 'title', 'is_pinned', 'published_at']);

        return Inertia::render('admin/dashboard', [
            'occupancy' => [
                'total_rooms' => $totalRooms,
                'occupied_rooms' => $occupiedRooms,
                'available_rooms' => $availableRooms,
                'booked_rooms' => $bookedRooms,
                'maintenance_rooms' => $maintenanceRooms,
                'occupancy_rate' => $occupancyRate,
                'active_leases' => $activeLeases,
                'upcoming_bookings' => $upcomingBookings,
            ],
            'finance' => [
                'month_label' => $now->translatedFormat('F Y'),
                'income_this_month' => $incomeThisMonth,
                'expense_this_month' => $expenseThisMonth,
                'net_this_month' => $incomeThisMonth - $expenseThisMonth,
                'unpaid_invoices_count' => $unpaidInvoicesCount,
                'unpaid_invoices_amount' => $unpaidInvoicesAmount,
                'overdue_invoices_count' => $overdueInvoicesCount,
                'overdue_invoices_amount' => $overdueInvoicesAmount,
            ],
            'operations' => [
                'open_tickets_count' => $openTicketsCount,
                'in_progress_tickets_count' => $inProgressTicketsCount,
                'failed_notifications_count' => $failedNotificationsCount,
                'active_announcements_count' => $activeAnnouncementsCount,
            ],
            'cashFlowTrend' => $cashFlowTrend,
            'invoiceBreakdown' => $invoiceBreakdown,
            'roomTypeOccupancy' => $roomTypeOccupancy,
            'overdueInvoices' => $overdueInvoices,
            'recentPayments' => $recentPayments,
            'openTickets' => $openTickets,
            'announcements' => $announcements,
        ]);
    }

    /**
     * @return list<array{month: string, label: string, income: int, expense: int}>
     */
    private function buildSixMonthTrend(CarbonImmutable $now): array
    {
        $start = $now->subMonths(5)->startOfMonth();
        $end = $now->endOfMonth();

        /** @var array<string, array{income: int, expense: int}> $buckets */
        $buckets = [];
        for ($i = 0; $i < 6; $i++) {
            $cursor = $start->addMonths($i);
            $buckets[$cursor->format('Y-m')] = ['income' => 0, 'expense' => 0];
        }

        $payments = Payment::query()
            ->where('status', PaymentStatus::Settlement)
            ->whereRaw('DATE(COALESCE(paid_at, created_at)) >= ?', [$start->toDateString()])
            ->whereRaw('DATE(COALESCE(paid_at, created_at)) <= ?', [$end->toDateString()])
            ->get(['amount', 'paid_at', 'created_at']);

        foreach ($payments as $payment) {
            $date = $payment->paid_at ?? $payment->created_at;
            if ($date === null) {
                continue;
            }
            $key = $date->timezone('Asia/Jakarta')->format('Y-m');
            if (isset($buckets[$key])) {
                $buckets[$key]['income'] += $payment->amount;
            }
        }

        $expenses = Expense::query()
            ->whereDate('expense_date', '>=', $start->toDateString())
            ->whereDate('expense_date', '<=', $end->toDateString())
            ->get(['amount', 'expense_date']);

        foreach ($expenses as $expense) {
            $key = CarbonImmutable::parse($expense->expense_date)->format('Y-m');
            if (isset($buckets[$key])) {
                $buckets[$key]['expense'] += $expense->amount;
            }
        }

        $trend = [];
        foreach ($buckets as $monthKey => $totals) {
            $trend[] = [
                'month' => $monthKey,
                'label' => CarbonImmutable::parse($monthKey.'-01')->translatedFormat('M Y'),
                'income' => $totals['income'],
                'expense' => $totals['expense'],
            ];
        }

        return $trend;
    }
}
