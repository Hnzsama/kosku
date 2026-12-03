import type { ColumnDef } from '@tanstack/react-table';
import { Images, Package, Pencil, Trash2 } from 'lucide-react';
import { StatusBadge } from '@/components/kosku/status-badge';
import { Button } from '@/components/ui/button';
import { formatRupiah } from '@/lib/format';
import type { RoomItem } from '../types';
import { getActiveTenantName, getEffectiveRoomPrice } from '../types';

export function getRoomColumns({
    isOwner,
    onOpenInventory,
    onOpenImages,
    onEdit,
    onDelete,
}: {
    isOwner: boolean;
    onOpenInventory: (roomId: number) => void;
    onOpenImages: (roomId: number) => void;
    onEdit: (room: RoomItem) => void;
    onDelete: (room: RoomItem) => void;
}): ColumnDef<RoomItem>[] {
    return [
        {
            id: 'code',
            accessorKey: 'code',
            header: 'Kamar',
            enableSorting: true,
            cell: ({ row }) => (
                <div>
                    <div className="font-semibold">{row.original.code}</div>
                    <div className="text-xs text-muted-foreground">
                        Lantai {row.original.floor}
                    </div>
                </div>
            ),
        },
        {
            id: 'room_type',
            header: 'Tipe Kamar',
            enableSorting: false,
            cell: ({ row }) => row.original.room_type.name,
        },
        {
            id: 'monthly_price',
            accessorKey: 'monthly_price',
            header: 'Tarif / Bulan',
            enableSorting: true,
            cell: ({ row }) => (
                <span className="font-medium tabular-nums">
                    {formatRupiah(getEffectiveRoomPrice(row.original))}
                </span>
            ),
        },
        {
            id: 'status',
            accessorKey: 'status',
            header: 'Status',
            enableSorting: true,
            cell: ({ row }) => (
                <StatusBadge domain="room" status={row.original.status} />
            ),
        },
        {
            id: 'tenant',
            header: 'Penghuni',
            enableSorting: false,
            cell: ({ row }) => {
                const tenantName = getActiveTenantName(row.original);
                return tenantName ? (
                    <span className="font-medium">{tenantName}</span>
                ) : (
                    <span className="text-xs text-muted-foreground">-</span>
                );
            },
        },
        {
            id: 'inventories',
            header: 'Inventaris',
            enableSorting: false,
            cell: ({ row }) => (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenInventory(row.original.id)}
                >
                    <Package className="mr-1.5 size-3.5" />
                    {row.original.inventories.length} item
                </Button>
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
                        onClick={() => onOpenImages(row.original.id)}
                        aria-label={`Foto kamar ${row.original.code}`}
                        title={`Foto (${row.original.images?.length ?? 0}/10)`}
                    >
                        <Images className="size-4" />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(row.original)}
                        aria-label={`Edit kamar ${row.original.code}`}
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
                            aria-label={`Hapus kamar ${row.original.code}`}
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    )}
                </div>
            ),
        },
    ];
}
