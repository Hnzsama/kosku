import type { ColumnDef } from '@tanstack/react-table';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { CashFlowEntry } from '../types';
import { CATEGORY_OR_METHOD_LABELS } from '../types';

function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

function formatDate(dateString: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(`${dateString}T00:00:00`));
}

export function getCashFlowColumns(): ColumnDef<CashFlowEntry>[] {
    return [
        {
            accessorKey: 'entry_date',
            header: 'Tanggal',
            cell: ({ row }) => (
                <span className="whitespace-nowrap text-sm tabular-nums text-muted-foreground">
                    {formatDate(row.original.entry_date)}
                </span>
            ),
        },
        {
            accessorKey: 'entry_type',
            header: 'Arus',
            cell: ({ row }) => {
                const isIncome = row.original.entry_type === 'income';
                return isIncome ? (
                    <Badge
                        variant="outline"
                        className="gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    >
                        <ArrowDownLeft className="h-3 w-3" />
                        Pemasukan
                    </Badge>
                ) : (
                    <Badge
                        variant="outline"
                        className="gap-1 border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                    >
                        <ArrowUpRight className="h-3 w-3" />
                        Pengeluaran
                    </Badge>
                );
            },
        },
        {
            accessorKey: 'description',
            header: 'Keterangan & Referensi',
            cell: ({ row }) => (
                <div className="max-w-[320px]">
                    <p className="truncate font-medium text-foreground">
                        {row.original.description}
                    </p>
                    <p className="truncate font-mono text-xs text-muted-foreground">
                        {row.original.reference}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'category_or_method',
            header: 'Kategori / Metode',
            cell: ({ row }) => (
                <span className="text-sm text-muted-foreground">
                    {CATEGORY_OR_METHOD_LABELS[row.original.category_or_method] ??
                        row.original.category_or_method}
                </span>
            ),
        },
        {
            accessorKey: 'amount',
            header: () => <div className="text-right">Nominal</div>,
            cell: ({ row }) => {
                const isIncome = row.original.entry_type === 'income';
                return (
                    <div
                        className={`text-right font-semibold tabular-nums ${
                            isIncome
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                        }`}
                    >
                        {isIncome ? '+' : '-'}
                        {formatRupiah(row.original.amount)}
                    </div>
                );
            },
        },
    ];
}
