import type { ColumnDef } from '@tanstack/react-table';
import { Ban, Banknote, Eye } from 'lucide-react';
import { StatusBadge } from '@/components/kosku/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate, formatRupiah } from '@/lib/format';
import type { InvoiceItem } from '../types';
import { INVOICE_TYPE_LABELS } from '../types';

export function getInvoiceColumns({
    isOwner,
    onViewDetail,
    onRecordPayment,
    onCancel,
}: {
    isOwner: boolean;
    onViewDetail: (invoice: InvoiceItem) => void;
    onRecordPayment: (invoice: InvoiceItem) => void;
    onCancel: (invoice: InvoiceItem) => void;
}): ColumnDef<InvoiceItem>[] {
    return [
        {
            id: 'invoice_number',
            header: 'No. Tagihan',
            enableSorting: false,
            cell: ({ row }) => (
                <div>
                    <div className="font-mono text-xs font-semibold">
                        {row.original.invoice_number}
                    </div>
                    <div className="text-xs text-muted-foreground">
                        {INVOICE_TYPE_LABELS[row.original.type]}
                        {row.original.period_month
                            ? ` • ${row.original.period_month}`
                            : ''}
                    </div>
                </div>
            ),
        },
        {
            id: 'tenant',
            header: 'Penghuni & Kamar',
            enableSorting: false,
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    <Badge variant="outline">
                        {row.original.lease.room.code}
                    </Badge>
                    <span className="font-medium">
                        {row.original.tenant.user.name}
                    </span>
                </div>
            ),
        },
        {
            id: 'total_amount',
            accessorKey: 'total_amount',
            header: 'Total & Terbayar',
            enableSorting: true,
            cell: ({ row }) => (
                <div>
                    <div className="font-medium tabular-nums">
                        {formatRupiah(row.original.total_amount)}
                    </div>
                    {row.original.paid_amount > 0 &&
                        row.original.status !== 'paid' && (
                            <div className="text-xs text-muted-foreground tabular-nums">
                                Terbayar:{' '}
                                {formatRupiah(row.original.paid_amount)}
                            </div>
                        )}
                </div>
            ),
        },
        {
            id: 'due_date',
            accessorKey: 'due_date',
            header: 'Jatuh Tempo',
            enableSorting: true,
            cell: ({ row }) => formatDate(row.original.due_date),
        },
        {
            id: 'status',
            accessorKey: 'status',
            header: 'Status',
            enableSorting: true,
            cell: ({ row }) => (
                <StatusBadge domain="invoice" status={row.original.status} />
            ),
        },
        {
            id: 'actions',
            header: () => <div className="text-right">Aksi</div>,
            enableSorting: false,
            cell: ({ row }) => {
                const canPay =
                    row.original.status !== 'paid' &&
                    row.original.status !== 'cancelled';

                return (
                    <div className="flex justify-end gap-1">
                        {canPay && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => onRecordPayment(row.original)}
                            >
                                <Banknote className="mr-1.5 size-3.5" />
                                Catat Bayar
                            </Button>
                        )}
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => onViewDetail(row.original)}
                            aria-label="Detail tagihan"
                        >
                            <Eye className="size-4" />
                        </Button>
                        {isOwner &&
                            canPay &&
                            row.original.paid_amount === 0 && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="text-muted-foreground hover:text-destructive"
                                    onClick={() => onCancel(row.original)}
                                    aria-label="Batalkan tagihan"
                                >
                                    <Ban className="size-4" />
                                </Button>
                            )}
                    </div>
                );
            },
        },
    ];
}
