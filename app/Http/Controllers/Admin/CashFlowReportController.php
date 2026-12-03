<?php

namespace App\Http\Controllers\Admin;

use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\Payment;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CashFlowReportController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorizeCashFlow($request);

        $search = $request->string('search')->trim()->toString();
        $type = $request->string('type')->toString();
        $datePreset = $request->string('date_preset')->toString() ?: 'year';
        $dateFrom = $request->string('date_from')->toString();
        $dateTo = $request->string('date_to')->toString();
        $direction = $request->string('direction')->toString() === 'asc' ? 'asc' : 'desc';
        $perPage = in_array($request->integer('per_page'), [10, 25, 50], true)
            ? $request->integer('per_page')
            : 10;

        [$resolvedFrom, $resolvedTo] = $this->resolveDateRange($datePreset, $dateFrom, $dateTo);

        $incomeBase = Payment::query()
            ->where('status', PaymentStatus::Settlement)
            ->when($resolvedFrom !== null, fn ($q) => $q->whereRaw('DATE(COALESCE(paid_at, created_at)) >= ?', [$resolvedFrom]))
            ->when($resolvedTo !== null, fn ($q) => $q->whereRaw('DATE(COALESCE(paid_at, created_at)) <= ?', [$resolvedTo]));

        $expenseBase = Expense::query()
            ->when($resolvedFrom !== null, fn ($q) => $q->whereDate('expense_date', '>=', $resolvedFrom))
            ->when($resolvedTo !== null, fn ($q) => $q->whereDate('expense_date', '<=', $resolvedTo));

        $totalIncome = (int) (clone $incomeBase)->sum('amount');
        $incomeCount = (int) (clone $incomeBase)->count();
        $totalExpense = (int) (clone $expenseBase)->sum('amount');
        $expenseCount = (int) (clone $expenseBase)->count();

        $monthlySeries = $this->buildMonthlySeries(
            (clone $incomeBase)->get(['amount', 'paid_at', 'created_at']),
            (clone $expenseBase)->get(['amount', 'expense_date']),
        );

        $expenseByCategory = DB::table('expenses')
            ->when($resolvedFrom !== null, fn (Builder $q) => $q->whereDate('expense_date', '>=', $resolvedFrom))
            ->when($resolvedTo !== null, fn (Builder $q) => $q->whereDate('expense_date', '<=', $resolvedTo))
            ->selectRaw('category, SUM(amount) as total, COUNT(*) as count')
            ->groupBy('category')
            ->orderByDesc('total')
            ->get()
            ->map(fn (object $row): array => [
                'category' => (string) $row->category,
                'total' => (int) $row->total,
                'count' => (int) $row->count,
            ])
            ->values();

        $ledgerQuery = $this->buildLedgerQuery($resolvedFrom, $resolvedTo, $type, $search);

        $entries = $ledgerQuery
            ->orderBy('entry_date', $direction)
            ->orderBy('entry_id', $direction)
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('admin/reports/cash-flow', [
            'entries' => $entries,
            'stats' => [
                'total_income' => $totalIncome,
                'income_count' => $incomeCount,
                'total_expense' => $totalExpense,
                'expense_count' => $expenseCount,
                'net_cash_flow' => $totalIncome - $totalExpense,
            ],
            'monthlySeries' => $monthlySeries,
            'expenseByCategory' => $expenseByCategory,
            'filters' => [
                'search' => $search,
                'type' => $type !== '' ? $type : 'all',
                'date_preset' => $datePreset,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'direction' => $direction,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $this->authorizeCashFlow($request);

        $search = $request->string('search')->trim()->toString();
        $type = $request->string('type')->toString();
        $datePreset = $request->string('date_preset')->toString() ?: 'year';
        $dateFrom = $request->string('date_from')->toString();
        $dateTo = $request->string('date_to')->toString();

        [$resolvedFrom, $resolvedTo] = $this->resolveDateRange($datePreset, $dateFrom, $dateTo);

        $rows = $this->buildLedgerQuery($resolvedFrom, $resolvedTo, $type, $search)
            ->orderBy('entry_date', 'desc')
            ->orderBy('entry_id', 'desc')
            ->get();

        $filename = 'laporan-arus-kas-'.now('Asia/Jakarta')->format('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($rows): void {
            $handle = fopen('php://output', 'w');

            if ($handle === false) {
                return;
            }

            // UTF-8 BOM for Excel compatibility
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, ['Tanggal', 'Tipe', 'Referensi', 'Keterangan', 'Kategori / Metode', 'Nominal (Rp)']);

            foreach ($rows as $row) {
                $isIncome = $row->entry_type === 'income';
                fputcsv($handle, [
                    $row->entry_date,
                    $isIncome ? 'Pemasukan' : 'Pengeluaran',
                    $row->reference ?? '-',
                    $row->description ?? '-',
                    $row->category_or_method ?? '-',
                    $isIncome ? (int) $row->amount : -((int) $row->amount),
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    private function authorizeCashFlow(Request $request): void
    {
        /** @var User|null $user */
        $user = $request->user();
        abort_unless(
            $user !== null && ($user->role === UserRole::Owner || $user->can('reports.cash-flow')),
            403,
        );
    }

    /**
     * @return array{0: string|null, 1: string|null}
     */
    private function resolveDateRange(string $datePreset, string $dateFrom, string $dateTo): array
    {
        $now = CarbonImmutable::now('Asia/Jakarta');

        return match ($datePreset) {
            'today' => [$now->toDateString(), $now->toDateString()],
            'week' => [$now->startOfWeek()->toDateString(), $now->endOfWeek()->toDateString()],
            'month' => [$now->startOfMonth()->toDateString(), $now->endOfMonth()->toDateString()],
            'year' => [$now->startOfYear()->toDateString(), $now->endOfYear()->toDateString()],
            'custom' => [
                $dateFrom !== '' ? $dateFrom : null,
                $dateTo !== '' ? $dateTo : ($dateFrom !== '' ? $dateFrom : null),
            ],
            default => [null, null],
        };
    }

    private function buildLedgerQuery(?string $resolvedFrom, ?string $resolvedTo, string $type, string $search): Builder
    {
        $isSqlite = DB::connection()->getDriverName() === 'sqlite';
        $incomeDescExpr = $isSqlite
            ? "(users.name || ' — Kamar ' || rooms.code)"
            : "CONCAT(users.name, ' — Kamar ', rooms.code)";
        $expenseRefExpr = $isSqlite
            ? "COALESCE(tickets.ticket_number, 'EXP-' || expenses.id)"
            : "COALESCE(tickets.ticket_number, CONCAT('EXP-', expenses.id))";

        $incomeQuery = DB::table('payments')
            ->join('invoices', 'payments.invoice_id', '=', 'invoices.id')
            ->join('leases', 'invoices.lease_id', '=', 'leases.id')
            ->join('tenants', 'leases.tenant_id', '=', 'tenants.id')
            ->join('users', 'tenants.user_id', '=', 'users.id')
            ->join('rooms', 'leases.room_id', '=', 'rooms.id')
            ->where('payments.status', PaymentStatus::Settlement->value)
            ->when($resolvedFrom !== null, fn (Builder $q) => $q->whereRaw('DATE(COALESCE(payments.paid_at, payments.created_at)) >= ?', [$resolvedFrom]))
            ->when($resolvedTo !== null, fn (Builder $q) => $q->whereRaw('DATE(COALESCE(payments.paid_at, payments.created_at)) <= ?', [$resolvedTo]))
            ->selectRaw("
                payments.id as entry_id,
                'income' as entry_type,
                DATE(COALESCE(payments.paid_at, payments.created_at)) as entry_date,
                invoices.invoice_number as reference,
                {$incomeDescExpr} as description,
                payments.method as category_or_method,
                payments.amount as amount
            ");

        $expenseQuery = DB::table('expenses')
            ->leftJoin('tickets', 'expenses.ticket_id', '=', 'tickets.id')
            ->when($resolvedFrom !== null, fn (Builder $q) => $q->whereDate('expenses.expense_date', '>=', $resolvedFrom))
            ->when($resolvedTo !== null, fn (Builder $q) => $q->whereDate('expenses.expense_date', '<=', $resolvedTo))
            ->selectRaw("
                expenses.id as entry_id,
                'expense' as entry_type,
                DATE(expenses.expense_date) as entry_date,
                {$expenseRefExpr} as reference,
                expenses.title as description,
                expenses.category as category_or_method,
                expenses.amount as amount
            ");

        $unionQuery = match ($type) {
            'income' => $incomeQuery,
            'expense' => $expenseQuery,
            default => $incomeQuery->unionAll($expenseQuery),
        };

        return DB::query()
            ->fromSub($unionQuery, 'ledger')
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $sub) use ($search): void {
                    $sub->where('reference', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%")
                        ->orWhere('category_or_method', 'like', "%{$search}%");
                });
            });
    }

    /**
     * @param  Collection<int, Payment>  $payments
     * @param  Collection<int, Expense>  $expenses
     * @return list<array{month: string, label: string, income: int, expense: int, net: int}>
     */
    private function buildMonthlySeries($payments, $expenses): array
    {
        /** @var array<string, array{income: int, expense: int}> $buckets */
        $buckets = [];

        foreach ($payments as $payment) {
            $date = $payment->paid_at ?? $payment->created_at;
            if ($date === null) {
                continue;
            }
            $monthKey = $date->timezone('Asia/Jakarta')->format('Y-m');
            $buckets[$monthKey] ??= ['income' => 0, 'expense' => 0];
            $buckets[$monthKey]['income'] += $payment->amount;
        }

        foreach ($expenses as $expense) {
            $monthKey = CarbonImmutable::parse($expense->expense_date)->format('Y-m');
            $buckets[$monthKey] ??= ['income' => 0, 'expense' => 0];
            $buckets[$monthKey]['expense'] += $expense->amount;
        }

        ksort($buckets);

        $result = [];
        foreach ($buckets as $monthKey => $totals) {
            $label = CarbonImmutable::parse($monthKey.'-01')->translatedFormat('M Y');

            $result[] = [
                'month' => $monthKey,
                'label' => $label,
                'income' => $totals['income'],
                'expense' => $totals['expense'],
                'net' => $totals['income'] - $totals['expense'],
            ];
        }

        return $result;
    }
}
