<?php

namespace App\Http\Controllers\Admin;

use App\Enums\InvoiceStatus;
use App\Enums\LeaseStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RecordManualPaymentRequest;
use App\Http\Requests\Admin\StoreInvoiceRequest;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\User;
use App\Services\Billing\InvoiceNumberGenerator;
use App\Services\Billing\PaymentSettlementService;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class InvoiceController extends Controller
{
    public function __construct(
        protected PaymentSettlementService $settlementService,
        protected InvoiceNumberGenerator $invoiceNumberGenerator,
    ) {}

    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Invoice::class);

        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->toString();
        $type = $request->string('type')->toString();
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

        $allowedSorts = ['due_date', 'total_amount', 'status', 'created_at'];
        $sortColumn = in_array($sort, $allowedSorts, true) ? $sort : 'due_date';

        $invoices = Invoice::query()
            ->with([
                'lease:id,room_id,tenant_id,status',
                'lease.room:id,code,floor',
                'tenant:id,user_id',
                'tenant.user:id,name,phone,email',
                'payments:id,invoice_id,order_id,method,amount,status,midtrans_payment_type,recorded_by,paid_at,notes',
                'payments.recordedBy:id,name',
            ])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($subQuery) use ($search): void {
                    $subQuery->where('invoice_number', 'like', "%{$search}%")
                        ->orWhereHas('tenant.user', fn ($u) => $u->where('name', 'like', "%{$search}%"))
                        ->orWhereHas('lease.room', fn ($r) => $r->where('code', 'like', "%{$search}%"));
                });
            })
            ->when($status !== '' && $status !== 'all', fn ($query) => $query->where('status', $status))
            ->when($type !== '' && $type !== 'all', fn ($query) => $query->where('type', $type))
            ->when($resolvedFrom !== null, fn ($query) => $query->whereDate('due_date', '>=', $resolvedFrom))
            ->when($resolvedTo !== null, fn ($query) => $query->whereDate('due_date', '<=', $resolvedTo))
            ->orderBy($sortColumn, $direction)
            ->paginate($perPage)
            ->withQueryString();

        $unpaidTotal = (int) Invoice::query()
            ->whereIn('status', [InvoiceStatus::Unpaid->value, InvoiceStatus::PendingPayment->value])
            ->selectRaw('COALESCE(SUM(total_amount - paid_amount), 0) as remaining')
            ->value('remaining');

        $overdueTotal = (int) Invoice::query()
            ->where('status', InvoiceStatus::Overdue->value)
            ->selectRaw('COALESCE(SUM(total_amount - paid_amount), 0) as remaining')
            ->value('remaining');

        $paidThisMonth = (int) Invoice::query()
            ->where('status', InvoiceStatus::Paid->value)
            ->whereMonth('paid_at', now()->month)
            ->whereYear('paid_at', now()->year)
            ->sum('paid_amount');

        $activeLeases = Lease::query()
            ->with(['room:id,code', 'tenant:id,user_id', 'tenant.user:id,name'])
            ->whereIn('status', [LeaseStatus::Active->value, LeaseStatus::Booked->value])
            ->orderByDesc('id')
            ->get(['id', 'room_id', 'tenant_id', 'status']);

        return Inertia::render('admin/invoices/index', [
            'invoices' => $invoices,
            'activeLeases' => $activeLeases,
            'stats' => [
                'unpaid_total' => $unpaidTotal,
                'overdue_total' => $overdueTotal,
                'paid_this_month' => $paidThisMonth,
            ],
            'filters' => [
                'search' => $search,
                'status' => $status ?: 'all',
                'type' => $type ?: 'all',
                'date_preset' => $datePreset,
                'date_from' => $dateFrom ?: null,
                'date_to' => $dateTo ?: null,
                'sort' => $sortColumn,
                'direction' => $direction,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function store(StoreInvoiceRequest $request): RedirectResponse
    {
        Gate::authorize('create', Invoice::class);

        /** @var Lease $lease */
        $lease = Lease::query()->findOrFail($request->integer('lease_id'));
        $amount = $request->integer('amount');

        Invoice::query()->create([
            'invoice_number' => $this->invoiceNumberGenerator->generate(),
            'lease_id' => $lease->id,
            'tenant_id' => $lease->tenant_id,
            'type' => $request->string('type')->toString(),
            'amount' => $amount,
            'late_fee_amount' => 0,
            'total_amount' => $amount,
            'paid_amount' => 0,
            'due_date' => $request->string('due_date')->toString(),
            'status' => InvoiceStatus::Unpaid,
            'notes' => $request->input('notes'),
        ]);

        return back()->with('success', 'Tagihan manual berhasil diterbitkan.');
    }

    public function recordPayment(RecordManualPaymentRequest $request, Invoice $invoice): RedirectResponse
    {
        Gate::authorize('recordPayment', $invoice);

        try {
            /** @var User $actor */
            $actor = $request->user();
            $this->settlementService->recordManualPayment($invoice, $request->validated(), $actor);

            return back()->with('success', 'Pembayaran berhasil dicatat.');
        } catch (InvalidArgumentException $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function cancel(Invoice $invoice): RedirectResponse
    {
        Gate::authorize('cancel', $invoice);

        if ($invoice->status === InvoiceStatus::Paid || $invoice->paid_amount > 0) {
            return back()->with('error', 'Tagihan yang sudah dibayar tidak dapat dibatalkan.');
        }

        $invoice->update(['status' => InvoiceStatus::Cancelled]);

        return back()->with('success', 'Tagihan berhasil dibatalkan.');
    }
}
