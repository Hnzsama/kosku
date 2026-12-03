import { Head, router } from '@inertiajs/react';
import { ArrowDownLeft, ArrowUpRight, Download, Scale } from 'lucide-react';
import { useMemo } from 'react';
import CashFlowReportController from '@/actions/App/Http/Controllers/Admin/CashFlowReportController';
import {
    DataTable,
    type DataTableQuery,
    type PaginatedData,
} from '@/components/kosku/data-table';
import {
    DateRangeFilter,
    type DatePreset,
} from '@/components/kosku/date-range-filter';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cashFlow } from '@/routes/admin/reports';
import { CashFlowChart } from './components/cash-flow-chart';
import { getCashFlowColumns } from './components/cash-flow-columns';
import type {
    CashFlowEntry,
    CashFlowFilters,
    CashFlowStats,
    ExpenseCategorySummary,
    MonthlyCashFlow,
} from './types';

interface Props {
    entries: PaginatedData<CashFlowEntry>;
    stats: CashFlowStats;
    monthlySeries: MonthlyCashFlow[];
    expenseByCategory: ExpenseCategorySummary[];
    filters: CashFlowFilters;
}

function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

export default function CashFlowReport({
    entries,
    stats,
    monthlySeries,
    expenseByCategory,
    filters,
}: Props) {
    const navigateWithFilters = (
        overrides: DataTableQuery & {
            type?: string;
            date_preset?: DatePreset;
            date_from?: string;
            date_to?: string;
        },
    ) => {
        const nextQuery = {
            search: overrides.search ?? filters.search,
            type: overrides.type ?? filters.type,
            date_preset: overrides.date_preset ?? filters.date_preset,
            date_from: overrides.date_from ?? filters.date_from,
            date_to: overrides.date_to ?? filters.date_to,
            direction: overrides.direction ?? filters.direction,
            per_page: overrides.per_page ?? filters.per_page,
            page: overrides.page ?? 1,
        };

        const cleaned: Record<string, string | number> = {};
        if (nextQuery.search !== '') {
            cleaned.search = nextQuery.search;
        }
        if (nextQuery.type !== 'all') {
            cleaned.type = nextQuery.type;
        }
        if (nextQuery.date_preset !== 'year') {
            cleaned.date_preset = nextQuery.date_preset;
        }
        if (nextQuery.date_preset === 'custom') {
            if (nextQuery.date_from !== '') {
                cleaned.date_from = nextQuery.date_from;
            }
            if (nextQuery.date_to !== '') {
                cleaned.date_to = nextQuery.date_to;
            }
        }
        if (nextQuery.direction !== 'desc') {
            cleaned.direction = nextQuery.direction;
        }
        if (nextQuery.per_page !== 10) {
            cleaned.per_page = nextQuery.per_page;
        }
        if (nextQuery.page > 1) {
            cleaned.page = nextQuery.page;
        }

        router.get(CashFlowReportController.index.url({ query: cleaned }), {}, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const columns = useMemo(() => getCashFlowColumns(), []);

    const exportUrl = useMemo(() => {
        const query: Record<string, string> = {};
        if (filters.search !== '') {
            query.search = filters.search;
        }
        if (filters.type !== 'all') {
            query.type = filters.type;
        }
        if (filters.date_preset !== 'year') {
            query.date_preset = filters.date_preset;
        }
        if (filters.date_preset === 'custom') {
            if (filters.date_from !== '') {
                query.date_from = filters.date_from;
            }
            if (filters.date_to !== '') {
                query.date_to = filters.date_to;
            }
        }

        return CashFlowReportController.export.url({ query });
    }, [filters]);

    return (
        <>
            <Head title="Laporan Arus Kas" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Laporan Arus Kas
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Rekap pemasukan sewa lunas, pengeluaran operasional, dan arus kas bersih kos.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <DateRangeFilter
                            value={{
                                date_preset: filters.date_preset,
                                date_from: filters.date_from || undefined,
                                date_to: filters.date_to || undefined,
                            }}
                            onChange={(next) => {
                                navigateWithFilters({
                                    date_preset: next.date_preset,
                                    date_from: next.date_from ?? '',
                                    date_to: next.date_to ?? '',
                                    page: 1,
                                });
                            }}
                        />
                        <Button variant="outline" asChild>
                            <a href={exportUrl}>
                                <Download className="mr-1.5 h-4 w-4" />
                                Ekspor CSV
                            </a>
                        </Button>
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardContent className="flex items-center justify-between p-5">
                            <div>
                                <p className="text-xs font-medium text-muted-foreground">
                                    Total Pemasukan ({stats.income_count} transaksi)
                                </p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                                    {formatRupiah(stats.total_income)}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <ArrowDownLeft className="h-5 w-5" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="flex items-center justify-between p-5">
                            <div>
                                <p className="text-xs font-medium text-muted-foreground">
                                    Total Pengeluaran ({stats.expense_count} transaksi)
                                </p>
                                <p className="mt-1 text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                                    {formatRupiah(stats.total_expense)}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                                <ArrowUpRight className="h-5 w-5" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="flex items-center justify-between p-5">
                            <div>
                                <p className="text-xs font-medium text-muted-foreground">
                                    Arus Kas Bersih
                                </p>
                                <p
                                    className={`mt-1 text-2xl font-bold tabular-nums ${
                                        stats.net_cash_flow >= 0
                                            ? 'text-primary'
                                            : 'text-rose-600 dark:text-rose-400'
                                    }`}
                                >
                                    {stats.net_cash_flow >= 0 ? '+' : ''}
                                    {formatRupiah(stats.net_cash_flow)}
                                </p>
                            </div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Scale className="h-5 w-5" />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <CashFlowChart
                    monthlySeries={monthlySeries}
                    expenseByCategory={expenseByCategory}
                    totalExpense={stats.total_expense}
                />

                <DataTable
                    columns={columns}
                    paginated={entries}
                    query={filters}
                    searchPlaceholder="Cari referensi, penghuni, atau keterangan..."
                    onQueryChange={(next) =>
                        navigateWithFilters({
                            ...next,
                            type: filters.type,
                            date_preset: filters.date_preset,
                            date_from: filters.date_from,
                            date_to: filters.date_to,
                        })
                    }
                    filtersSlot={
                        <div className="flex items-center gap-1 rounded-lg border bg-muted/40 p-1">
                            {[
                                { value: 'all', label: 'Semua' },
                                { value: 'income', label: 'Pemasukan' },
                                { value: 'expense', label: 'Pengeluaran' },
                            ].map((tab) => (
                                <button
                                    key={tab.value}
                                    type="button"
                                    onClick={() =>
                                        navigateWithFilters({ type: tab.value, page: 1 })
                                    }
                                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                                        filters.type === tab.value
                                            ? 'bg-background text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    }
                    emptyTitle="Belum ada mutasi kas"
                    emptyDescription="Transaksi pemasukan lunas dan pengeluaran operasional akan muncul di sini."
                />
            </div>
        </>
    );
}

CashFlowReport.layout = {
    breadcrumbs: [{ title: 'Laporan Arus Kas', href: cashFlow() }],
};
