import type { ColumnDef } from '@tanstack/react-table';
import {
    Ban,
    Eye,
    LogIn,
    LogOut,
} from 'lucide-react';
import { StatusBadge } from '@/components/kosku/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate, formatRupiah } from '@/lib/format';
import type { LeaseItem } from '../types';

export function getLeaseColumns({
    onViewDetail,
    onCheckIn,
    onCheckOut,
    onCancelBooking,
}: {
    onViewDetail: (lease: LeaseItem) => void;
    onCheckIn: (lease: LeaseItem) => void;
    onCheckOut: (lease: LeaseItem) => void;
    onCancelBooking: (lease: LeaseItem) => void;
}): ColumnDef<LeaseItem>[] {
    return [
        {
            id: 'room',
            header: 'Kamar & Penghuni',
            enableSorting: false,
            cell: ({ row }) => (
                <div className="flex items-center gap-2.5">
                    <Badge variant="outline" className="font-semibold">
                        {row.original.room.code}
                    </Badge>
                    <div>
                        <div className="font-medium">
                            {row.original.tenant.user.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                            {row.original.room.room_type.name} • Jt. tempo tgl{' '}
                            {row.original.due_day}
                        </div>
                    </div>
                </div>
            ),
        },
        {
            id: 'check_in_date',
            accessorKey: 'check_in_date',
            header: 'Tanggal Masuk',
            enableSorting: true,
            cell: ({ row }) => (
                <div className="text-sm">
                    {row.original.status === 'booked' ? (
                        <div>
                            <span className="text-xs text-muted-foreground">
                                Rencana:{' '}
                            </span>
                            {formatDate(row.original.check_in_date)}
                        </div>
                    ) : (
                        <div>{formatDate(row.original.check_in_date)}</div>
                    )}
                    {row.original.end_date && (
                        <div className="text-xs text-muted-foreground">
                            s/d {formatDate(row.original.end_date)}
                        </div>
                    )}
                </div>
            ),
        },
        {
            id: 'monthly_rent',
            accessorKey: 'monthly_rent',
            header: 'Sewa / Bulan',
            enableSorting: true,
            cell: ({ row }) => (
                <div>
                    <div className="font-medium tabular-nums">
                        {formatRupiah(row.original.monthly_rent)}
                    </div>
                    <div className="text-xs text-muted-foreground tabular-nums">
                        Deposit: {formatRupiah(row.original.deposit_paid)} /{' '}
                        {formatRupiah(row.original.deposit_amount)}
                    </div>
                </div>
            ),
        },
        {
            id: 'status',
            accessorKey: 'status',
            header: 'Status',
            enableSorting: true,
            cell: ({ row }) => (
                <div className="flex flex-col items-start gap-1">
                    <StatusBadge domain="lease" status={row.original.status} />
                    {row.original.invoices.length > 0 && (
                        <span className="text-xs text-amber-600 dark:text-amber-400">
                            {row.original.invoices.length} tagihan belum lunas
                        </span>
                    )}
                </div>
            ),
        },
        {
            id: 'actions',
            header: () => <div className="text-right">Aksi</div>,
            enableSorting: false,
            cell: ({ row }) => (
                <div className="flex justify-end gap-1">
                    {row.original.status === 'booked' && (
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => onCheckIn(row.original)}
                            >
                                <LogIn className="mr-1.5 size-3.5" />
                                Check-in
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="text-muted-foreground hover:text-destructive"
                                onClick={() => onCancelBooking(row.original)}
                                aria-label="Batalkan booking"
                            >
                                <Ban className="size-4" />
                            </Button>
                        </>
                    )}
                    {row.original.status === 'active' && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onCheckOut(row.original)}
                        >
                            <LogOut className="mr-1.5 size-3.5" />
                            Check-out
                        </Button>
                    )}
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onViewDetail(row.original)}
                        aria-label="Detail kontrak"
                    >
                        <Eye className="size-4" />
                    </Button>
                </div>
            ),
        },
    ];
}
