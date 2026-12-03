import { Head, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import ExpenseController from '@/actions/App/Http/Controllers/Admin/ExpenseController';
import { ConfirmDialog } from '@/components/kosku/confirm-dialog';
import type { PaginatedData } from '@/components/kosku/data-table';
import { DataTable } from '@/components/kosku/data-table';
import { DateRangeFilter } from '@/components/kosku/date-range-filter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { formatRupiah } from '@/lib/format';
import { index as expensesIndex } from '@/routes/admin/expenses';
import { getExpenseColumns } from './components/expense-columns';
import { ExpenseFormSheet } from './components/expense-form-sheet';
import { ExpenseReceiptSheet } from './components/expense-receipt-sheet';
import type { ExpenseFilters, ExpenseItem, ExpenseStats } from './types';
import { EXPENSE_CATEGORY_LABELS } from './types';

export default function ExpensesIndex({
    expenses,
    stats,
    filters,
}: {
    expenses: PaginatedData<ExpenseItem>;
    stats: ExpenseStats;
    filters: ExpenseFilters;
}) {
    const [formOpen, setFormOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<ExpenseItem | null>(null);
    const [receiptItem, setReceiptItem] = useState<ExpenseItem | null>(null);
    const [deletingItem, setDeletingItem] = useState<ExpenseItem | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleQueryChange = (nextQuery: ExpenseFilters) => {
        router.get(
            expensesIndex().url,
            {
                search: nextQuery.search,
                category:
                    nextQuery.category && nextQuery.category !== 'all'
                        ? nextQuery.category
                        : undefined,
                date_preset:
                    nextQuery.date_preset && nextQuery.date_preset !== 'all'
                        ? nextQuery.date_preset
                        : undefined,
                date_from: nextQuery.date_from || undefined,
                date_to: nextQuery.date_to || undefined,
                sort: nextQuery.sort,
                direction: nextQuery.direction,
                per_page: nextQuery.per_page,
                page: nextQuery.page,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleDelete = () => {
        if (!deletingItem) {
            return;
        }

        setIsDeleting(true);
        router.delete(ExpenseController.destroy(deletingItem.id).url, {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
                setDeletingItem(null);
            },
        });
    };

    const columns = getExpenseColumns({
        onViewReceipt: (item) => setReceiptItem(item),
        onEdit: (item) => {
            setEditingItem(item);
            setFormOpen(true);
        },
        onDelete: (item) => setDeletingItem(item),
    });

    return (
        <>
            <Head title="Pengeluaran Operasional" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight">
                            Pengeluaran Operasional
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Catat biaya listrik, air, internet, gaji penjaga,
                            dan perbaikan kos.
                        </p>
                    </div>
                    <Button
                        type="button"
                        onClick={() => {
                            setEditingItem(null);
                            setFormOpen(true);
                        }}
                    >
                        <Plus className="mr-2 size-4" />
                        Catat Pengeluaran
                    </Button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Card className="border-border/70">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Pengeluaran Bulan Ini
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold tabular-nums">
                                {formatRupiah(stats.this_month_total)}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Jumlah Transaksi Bulan Ini
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold tabular-nums">
                                {stats.this_month_count}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Total Sesuai Filter
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold tabular-nums">
                                {formatRupiah(stats.filtered_total)}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <DataTable
                    columns={columns}
                    paginated={expenses}
                    query={filters}
                    searchPlaceholder="Cari judul atau catatan..."
                    emptyTitle="Belum ada catatan pengeluaran"
                    emptyDescription="Catat pengeluaran operasional kos agar arus kas bersih tercatat akurat."
                    onQueryChange={(next) =>
                        handleQueryChange({
                            ...next,
                            category: filters.category,
                            date_preset: filters.date_preset,
                            date_from: filters.date_from,
                            date_to: filters.date_to,
                        })
                    }
                    filtersSlot={
                        <>
                            <DateRangeFilter
                                value={{
                                    date_preset: filters.date_preset ?? 'all',
                                    date_from: filters.date_from ?? undefined,
                                    date_to: filters.date_to ?? undefined,
                                }}
                                onChange={(nextDate) =>
                                    handleQueryChange({
                                        ...filters,
                                        date_preset: nextDate.date_preset,
                                        date_from: nextDate.date_from,
                                        date_to: nextDate.date_to,
                                        page: 1,
                                    })
                                }
                            />

                            <Select
                                value={filters.category ?? 'all'}
                                onValueChange={(value) =>
                                    handleQueryChange({
                                        ...filters,
                                        category: value,
                                        page: 1,
                                    })
                                }
                            >
                                <SelectTrigger className="w-[165px]">
                                    <SelectValue placeholder="Kategori" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Semua Kategori
                                    </SelectItem>
                                    {Object.entries(
                                        EXPENSE_CATEGORY_LABELS,
                                    ).map(([value, label]) => (
                                        <SelectItem key={value} value={value}>
                                            {label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </>
                    }
                />
            </div>

            <ExpenseFormSheet
                open={formOpen}
                onOpenChange={setFormOpen}
                editingItem={editingItem}
            />

            <ExpenseReceiptSheet
                expense={receiptItem}
                onClose={() => setReceiptItem(null)}
            />

            <ConfirmDialog
                open={deletingItem !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeletingItem(null);
                    }
                }}
                title="Hapus Catatan Pengeluaran?"
                description={`Pengeluaran "${deletingItem?.title ?? ''}" akan dihapus permanen.`}
                confirmLabel="Hapus"
                processing={isDeleting}
                onConfirm={handleDelete}
            />
        </>
    );
}

ExpensesIndex.layout = {
    breadcrumbs: [{ title: 'Pengeluaran', href: expensesIndex() }],
};
