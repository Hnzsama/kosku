import type { ColumnDef } from '@tanstack/react-table';
import { FileImage, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate, formatRupiah } from '@/lib/format';
import type { ExpenseItem } from '../types';
import { EXPENSE_CATEGORY_LABELS } from '../types';

export function getExpenseColumns({
    onViewReceipt,
    onEdit,
    onDelete,
}: {
    onViewReceipt: (item: ExpenseItem) => void;
    onEdit: (item: ExpenseItem) => void;
    onDelete: (item: ExpenseItem) => void;
}): ColumnDef<ExpenseItem>[] {
    return [
        {
            id: 'expense_date',
            accessorKey: 'expense_date',
            header: 'Tanggal',
            enableSorting: true,
            cell: ({ row }) => formatDate(row.original.expense_date),
        },
        {
            id: 'category',
            accessorKey: 'category',
            header: 'Kategori',
            enableSorting: true,
            cell: ({ row }) => (
                <Badge variant="outline">
                    {EXPENSE_CATEGORY_LABELS[row.original.category]}
                </Badge>
            ),
        },
        {
            id: 'title',
            header: 'Keterangan',
            enableSorting: false,
            cell: ({ row }) => (
                <div className="max-w-[260px]">
                    <div className="truncate font-medium">
                        {row.original.title}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                        {row.original.recorded_by?.name ?? '-'}
                        {row.original.ticket
                            ? ` • Tiket ${row.original.ticket.ticket_number}`
                            : ''}
                    </div>
                </div>
            ),
        },
        {
            id: 'amount',
            accessorKey: 'amount',
            header: 'Nominal',
            enableSorting: true,
            cell: ({ row }) => (
                <span className="font-semibold tabular-nums">
                    {formatRupiah(row.original.amount)}
                </span>
            ),
        },
        {
            id: 'receipt',
            header: 'Nota',
            enableSorting: false,
            cell: ({ row }) =>
                row.original.receipt_path ? (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onViewReceipt(row.original)}
                    >
                        <FileImage className="mr-1.5 size-3.5" />
                        Lihat Nota
                    </Button>
                ) : (
                    <span className="text-xs text-muted-foreground">-</span>
                ),
        },
        {
            id: 'actions',
            header: () => <div className="text-right">Aksi</div>,
            enableSorting: false,
            cell: ({ row }) =>
                row.original.can_modify ? (
                    <div className="flex justify-end gap-1">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => onEdit(row.original)}
                            aria-label="Edit pengeluaran"
                        >
                            <Pencil className="size-4" />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => onDelete(row.original)}
                            aria-label="Hapus pengeluaran"
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    </div>
                ) : (
                    <div className="text-right text-xs text-muted-foreground">
                        Terkunci
                    </div>
                ),
        },
    ];
}
