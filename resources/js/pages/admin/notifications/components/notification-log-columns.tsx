import type { ColumnDef } from '@tanstack/react-table';
import { Eye, Mail, MessageCircle, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/format';
import type { NotificationLogItem } from '../types';
import { NOTIFICATION_STATUS_STYLE, TEMPLATE_KEY_LABELS } from '../types';

export function getNotificationLogColumns({
    isOwner,
    onViewDetail,
    onRetry,
}: {
    isOwner: boolean;
    onViewDetail: (log: NotificationLogItem) => void;
    onRetry: (log: NotificationLogItem) => void;
}): ColumnDef<NotificationLogItem>[] {
    return [
        {
            id: 'recipient',
            header: 'Penerima & Template',
            enableSorting: false,
            cell: ({ row }) => (
                <div>
                    <div className="font-medium">
                        {row.original.tenant?.user?.name ?? '-'}
                    </div>
                    <div className="text-xs text-muted-foreground">
                        {row.original.recipient} •{' '}
                        {TEMPLATE_KEY_LABELS[row.original.template_key] ??
                            row.original.template_key}
                    </div>
                </div>
            ),
        },
        {
            id: 'channel',
            accessorKey: 'channel',
            header: 'Kanal',
            enableSorting: true,
            cell: ({ row }) => (
                <Badge variant="outline" className="gap-1.5">
                    {row.original.channel === 'email' ? (
                        <Mail className="size-3" />
                    ) : (
                        <MessageCircle className="size-3" />
                    )}
                    {row.original.channel === 'email' ? 'Email' : 'WhatsApp'}
                    <span className="text-muted-foreground">
                        ({row.original.provider})
                    </span>
                </Badge>
            ),
        },
        {
            id: 'invoice',
            header: 'Tagihan',
            enableSorting: false,
            cell: ({ row }) =>
                row.original.invoice ? (
                    <span className="font-mono text-xs">
                        {row.original.invoice.invoice_number}
                    </span>
                ) : (
                    <span className="text-xs text-muted-foreground">-</span>
                ),
        },
        {
            id: 'status',
            accessorKey: 'status',
            header: 'Status',
            enableSorting: true,
            cell: ({ row }) => {
                const cfg = NOTIFICATION_STATUS_STYLE[row.original.status];
                return (
                    <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.className}`}
                    >
                        <span className={`size-1.5 rounded-full ${cfg.dot}`} />
                        {cfg.label}
                    </span>
                );
            },
        },
        {
            id: 'created_at',
            accessorKey: 'created_at',
            header: 'Waktu',
            enableSorting: true,
            cell: ({ row }) => (
                <div className="text-xs text-muted-foreground">
                    {formatDateTime(
                        row.original.sent_at ?? row.original.created_at,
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
                    {isOwner && row.original.status === 'failed' && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onRetry(row.original)}
                        >
                            <RotateCcw className="mr-1.5 size-3.5" />
                            Retry
                        </Button>
                    )}
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onViewDetail(row.original)}
                        aria-label="Detail log notifikasi"
                    >
                        <Eye className="size-4" />
                    </Button>
                </div>
            ),
        },
    ];
}
