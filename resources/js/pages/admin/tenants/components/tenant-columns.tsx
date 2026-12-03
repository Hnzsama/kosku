import type { ColumnDef } from '@tanstack/react-table';
import { Eye, FileCheck2, Pencil, Phone, Trash2 } from 'lucide-react';
import { StatusBadge } from '@/components/kosku/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { TenantItem } from '../types';

export function getTenantColumns({
    isOwner,
    onViewDetail,
    onEdit,
    onDelete,
}: {
    isOwner: boolean;
    onViewDetail: (item: TenantItem) => void;
    onEdit: (item: TenantItem) => void;
    onDelete: (item: TenantItem) => void;
}): ColumnDef<TenantItem>[] {
    return [
        {
            id: 'name',
            header: 'Penghuni',
            enableSorting: true,
            cell: ({ row }) => (
                <div>
                    <div className="font-medium">{row.original.user.name}</div>
                    <div className="text-xs text-muted-foreground">
                        {row.original.user.email}
                    </div>
                </div>
            ),
        },
        {
            id: 'phone',
            header: 'No. HP / WA',
            enableSorting: false,
            cell: ({ row }) =>
                row.original.user.phone ? (
                    <span className="inline-flex items-center gap-1.5 text-sm tabular-nums">
                        <Phone className="size-3.5 text-muted-foreground" />
                        {row.original.user.phone}
                    </span>
                ) : (
                    <span className="text-xs text-muted-foreground">-</span>
                ),
        },
        {
            id: 'room',
            header: 'Kamar & Status',
            enableSorting: false,
            cell: ({ row }) => {
                const activeLease = row.original.leases[0];
                if (!activeLease?.room) {
                    return (
                        <span className="text-xs text-muted-foreground">
                            Belum menghuni
                        </span>
                    );
                }

                return (
                    <div className="flex items-center gap-2">
                        <Badge variant="outline">
                            {activeLease.room.code}
                        </Badge>
                        <StatusBadge
                            domain="lease"
                            status={activeLease.status}
                        />
                    </div>
                );
            },
        },
        {
            id: 'occupation',
            header: 'Pekerjaan',
            enableSorting: false,
            cell: ({ row }) =>
                row.original.occupation ?? (
                    <span className="text-xs text-muted-foreground">-</span>
                ),
        },
        {
            id: 'id_card',
            header: 'KTP',
            enableSorting: false,
            cell: ({ row }) =>
                row.original.id_card_path ? (
                    <Badge
                        variant="outline"
                        className="border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    >
                        <FileCheck2 className="mr-1 size-3" />
                        Terunggah
                    </Badge>
                ) : (
                    <span className="text-xs text-muted-foreground">
                        Belum ada
                    </span>
                ),
        },
        {
            id: 'actions',
            header: () => <div className="text-right">Aksi</div>,
            enableSorting: false,
            cell: ({ row }) => (
                <div className="flex justify-end gap-1">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onViewDetail(row.original)}
                        aria-label={`Detail ${row.original.user.name}`}
                    >
                        <Eye className="size-4" />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(row.original)}
                        aria-label={`Edit ${row.original.user.name}`}
                    >
                        <Pencil className="size-4" />
                    </Button>
                    {isOwner && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => onDelete(row.original)}
                            aria-label={`Hapus ${row.original.user.name}`}
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    )}
                </div>
            ),
        },
    ];
}
