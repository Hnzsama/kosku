import type { ColumnDef } from '@tanstack/react-table';
import { Eye, Trash2 } from 'lucide-react';
import { StatusBadge } from '@/components/kosku/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import type { TicketItem } from '../types';
import { TICKET_CATEGORY_LABELS, TICKET_PRIORITY_LABELS } from '../types';

export function getTicketColumns({
    isOwner,
    onViewDetail,
    onDelete,
}: {
    isOwner: boolean;
    onViewDetail: (ticket: TicketItem) => void;
    onDelete: (ticket: TicketItem) => void;
}): ColumnDef<TicketItem>[] {
    return [
        {
            id: 'title',
            header: 'Tiket & Masalah',
            enableSorting: false,
            cell: ({ row }) => (
                <div className="max-w-[260px]">
                    <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-muted-foreground">
                            {row.original.ticket_number}
                        </span>
                        <Badge variant="outline">
                            {TICKET_CATEGORY_LABELS[row.original.category]}
                        </Badge>
                    </div>
                    <div className="mt-0.5 truncate font-medium">
                        {row.original.title}
                    </div>
                </div>
            ),
        },
        {
            id: 'room',
            header: 'Kamar & Pelapor',
            enableSorting: false,
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    <Badge variant="outline">{row.original.room.code}</Badge>
                    <span className="text-sm">
                        {row.original.tenant.user.name}
                    </span>
                </div>
            ),
        },
        {
            id: 'priority',
            accessorKey: 'priority',
            header: 'Prioritas',
            enableSorting: true,
            cell: ({ row }) => {
                const cfg = TICKET_PRIORITY_LABELS[row.original.priority];
                return (
                    <Badge variant="outline" className={cfg.className}>
                        {cfg.label}
                    </Badge>
                );
            },
        },
        {
            id: 'status',
            accessorKey: 'status',
            header: 'Status',
            enableSorting: true,
            cell: ({ row }) => (
                <StatusBadge domain="ticket" status={row.original.status} />
            ),
        },
        {
            id: 'created_at',
            accessorKey: 'created_at',
            header: 'Tanggal Lapor',
            enableSorting: true,
            cell: ({ row }) => formatDate(row.original.created_at),
        },
        {
            id: 'actions',
            header: () => <div className="text-right">Aksi</div>,
            enableSorting: false,
            cell: ({ row }) => (
                <div className="flex justify-end gap-1">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onViewDetail(row.original)}
                    >
                        <Eye className="mr-1.5 size-3.5" />
                        Tindak Lanjut
                    </Button>
                    {isOwner && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => onDelete(row.original)}
                            aria-label="Hapus tiket"
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    )}
                </div>
            ),
        },
    ];
}
