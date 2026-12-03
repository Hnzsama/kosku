<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreExpenseRequest;
use App\Http\Requests\Admin\UpdateExpenseRequest;
use App\Models\Expense;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExpenseController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Expense::class);

        $search = $request->string('search')->trim()->toString();
        $category = $request->string('category')->toString();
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

        $allowedSorts = ['expense_date', 'amount', 'category', 'created_at'];
        $sortColumn = in_array($sort, $allowedSorts, true) ? $sort : 'expense_date';

        $baseQuery = Expense::query()
            ->with(['recordedBy:id,name', 'ticket:id,ticket_number'])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($subQuery) use ($search): void {
                    $subQuery->where('title', 'like', "%{$search}%")
                        ->orWhere('notes', 'like', "%{$search}%");
                });
            })
            ->when($category !== '' && $category !== 'all', fn ($query) => $query->where('category', $category))
            ->when($resolvedFrom !== null, fn ($query) => $query->whereDate('expense_date', '>=', $resolvedFrom))
            ->when($resolvedTo !== null, fn ($query) => $query->whereDate('expense_date', '<=', $resolvedTo));

        $filteredTotal = (int) (clone $baseQuery)->sum('amount');

        $expenses = $baseQuery
            ->orderBy($sortColumn, $direction)
            ->paginate($perPage)
            ->withQueryString();

        /** @var User $currentUser */
        $currentUser = $request->user();

        $expenses->through(function (Expense $expense) use ($currentUser): array {
            return [
                ...$expense->toArray(),
                'can_modify' => $currentUser->role === UserRole::Owner
                    || ($expense->recorded_by === $currentUser->id
                        && $expense->created_at !== null
                        && $expense->created_at->greaterThan(now()->subHours(24))),
            ];
        });

        $thisMonthTotal = (int) Expense::query()
            ->whereYear('expense_date', now()->year)
            ->whereMonth('expense_date', now()->month)
            ->sum('amount');

        $thisMonthCount = (int) Expense::query()
            ->whereYear('expense_date', now()->year)
            ->whereMonth('expense_date', now()->month)
            ->count();

        return Inertia::render('admin/expenses/index', [
            'expenses' => $expenses,
            'stats' => [
                'this_month_total' => $thisMonthTotal,
                'this_month_count' => $thisMonthCount,
                'filtered_total' => $filteredTotal,
            ],
            'filters' => [
                'search' => $search,
                'category' => $category ?: 'all',
                'date_preset' => $datePreset,
                'date_from' => $dateFrom ?: null,
                'date_to' => $dateTo ?: null,
                'sort' => $sortColumn,
                'direction' => $direction,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function store(StoreExpenseRequest $request): RedirectResponse
    {
        Gate::authorize('create', Expense::class);

        $receiptPath = $request->hasFile('receipt')
            ? $request->file('receipt')?->store('receipts', 'local')
            : null;

        /** @var User $actor */
        $actor = $request->user();

        Expense::query()->create([
            'category' => $request->string('category')->toString(),
            'title' => $request->string('title')->toString(),
            'amount' => $request->integer('amount'),
            'expense_date' => $request->string('expense_date')->toString(),
            'ticket_id' => $request->input('ticket_id'),
            'receipt_path' => $receiptPath,
            'notes' => $request->input('notes'),
            'recorded_by' => $actor->id,
        ]);

        return back()->with('success', 'Pengeluaran berhasil dicatat.');
    }

    public function update(UpdateExpenseRequest $request, Expense $expense): RedirectResponse
    {
        Gate::authorize('update', $expense);

        $receiptPath = $expense->receipt_path;
        if ($request->hasFile('receipt')) {
            if ($expense->receipt_path && Storage::disk('local')->exists($expense->receipt_path)) {
                Storage::disk('local')->delete($expense->receipt_path);
            }
            $receiptPath = $request->file('receipt')?->store('receipts', 'local');
        }

        $expense->update([
            'category' => $request->string('category')->toString(),
            'title' => $request->string('title')->toString(),
            'amount' => $request->integer('amount'),
            'expense_date' => $request->string('expense_date')->toString(),
            'ticket_id' => $request->input('ticket_id'),
            'receipt_path' => $receiptPath,
            'notes' => $request->input('notes'),
        ]);

        return back()->with('success', 'Data pengeluaran berhasil diperbarui.');
    }

    public function destroy(Expense $expense): RedirectResponse
    {
        Gate::authorize('delete', $expense);

        if ($expense->receipt_path && Storage::disk('local')->exists($expense->receipt_path)) {
            Storage::disk('local')->delete($expense->receipt_path);
        }

        $expense->delete();

        return back()->with('success', 'Data pengeluaran berhasil dihapus.');
    }

    public function receipt(Expense $expense): StreamedResponse
    {
        Gate::authorize('view', $expense);

        abort_unless(
            $expense->receipt_path && Storage::disk('local')->exists($expense->receipt_path),
            404,
        );

        return Storage::disk('local')->response($expense->receipt_path);
    }
}
