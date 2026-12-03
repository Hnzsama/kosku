import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatRupiah } from '@/lib/format';
import type { RoomTypeItem } from '../types';

export function getRoomTypeColumns({
    onEdit,
    onDelete,
}: {
    onEdit: (item: RoomTypeItem) => void;
    onDelete: (item: RoomTypeItem) => void;
}): ColumnDef<RoomTypeItem>[] {
    return [
        {
            id: 'name',
            accessorKey: 'name',
            header: 'Nama Tipe',
            enableSorting: true,
            cell: ({ row }) => (
                <div className="max-w-[220px]">
                    <div className="font-medium">{row.original.name}</div>
                    {row.original.description && (
                        <div className="truncate text-xs text-muted-foreground">
                            {row.original.description}
                        </div>
                    )}
                </div>
            ),
        },
        {
            id: 'base_monthly_price',
            accessorKey: 'base_monthly_price',
            header: 'Tarif / Bulan',
            enableSorting: true,
            cell: ({ row }) => (
                <span className="font-medium tabular-nums">
                    {formatRupiah(row.original.base_monthly_price)}
                </span>
            ),
        },
        {
            id: 'deposit_amount',
            accessorKey: 'deposit_amount',
            header: 'Deposit',
            enableSorting: true,
            cell: ({ row }) => (
                <span className="tabular-nums">
                    {formatRupiah(row.original.deposit_amount)}
                </span>
            ),
        },
        {
            id: 'facilities',
            header: 'Fasilitas',
            enableSorting: false,
            cell: ({ row }) => {
                const items = row.original.facilities ?? [];
                if (items.length === 0) {
                    return (
                        <span className="text-xs text-muted-foreground">-</span>
                    );
                }
                return (
                    <div className="flex max-w-[280px] flex-wrap gap-1">
                        {items.slice(0, 3).map((facility) => (
                            <Badge key={facility} variant="secondary">
                                {facility}
                            </Badge>
                        ))}
                        {items.length > 3 && (
                            <Badge variant="outline">
                                +{items.length - 3}
                            </Badge>
                        )}
                    </div>
                );
            },
        },
        {
            id: 'rooms_count',
            accessorKey: 'rooms_count',
            header: 'Unit Kamar',
            enableSorting: true,
            cell: ({ row }) => (
                <Badge variant="outline">
                    {row.original.rooms_count} kamar
                </Badge>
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
                        onClick={() => onEdit(row.original)}
                        aria-label={`Edit ${row.original.name}`}
                    >
                        <Pencil className="size-4" />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => onDelete(row.original)}
                        aria-label={`Hapus ${row.original.name}`}
                    >
                        <Trash2 className="size-4" />
                    </Button>
                </div>
            ),
        },
    ];
}
