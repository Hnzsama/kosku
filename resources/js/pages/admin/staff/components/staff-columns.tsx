import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Power, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { StaffUser } from '../types';

interface GetStaffColumnsOptions {
    onEdit: (staff: StaffUser) => void;
    onToggleActive: (staff: StaffUser) => void;
    onDelete: (staff: StaffUser) => void;
}

function formatDate(dateString: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(dateString));
}

export function getStaffColumns({
    onEdit,
    onToggleActive,
    onDelete,
}: GetStaffColumnsOptions): ColumnDef<StaffUser>[] {
    return [
        {
            accessorKey: 'name',
            header: 'Nama & Email',
            cell: ({ row }) => (
                <div>
                    <p className="font-medium text-foreground">{row.original.name}</p>
                    <p className="text-xs text-muted-foreground">{row.original.email}</p>
                </div>
            ),
        },
        {
            accessorKey: 'phone',
            header: 'No. WhatsApp / HP',
            cell: ({ row }) => (
                <span className="text-sm tabular-nums text-muted-foreground">
                    {row.original.phone || '-'}
                </span>
            ),
        },
        {
            accessorKey: 'is_active',
            header: 'Status',
            cell: ({ row }) =>
                row.original.is_active ? (
                    <Badge
                        variant="outline"
                        className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    >
                        Aktif
                    </Badge>
                ) : (
                    <Badge
                        variant="outline"
                        className="border-zinc-500/30 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400"
                    >
                        Nonaktif
                    </Badge>
                ),
        },
        {
            accessorKey: 'created_at',
            header: 'Terdaftar',
            cell: ({ row }) => (
                <span className="whitespace-nowrap text-sm text-muted-foreground">
                    {formatDate(row.original.created_at)}
                </span>
            ),
        },
        {
            id: 'actions',
            header: () => <div className="text-right">Aksi</div>,
            cell: ({ row }) => (
                <div className="flex items-center justify-end gap-1">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Edit Staff"
                        onClick={() => onEdit(row.original)}
                    >
                        <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title={
                            row.original.is_active
                                ? 'Nonaktifkan Akun'
                                : 'Aktifkan Akun'
                        }
                        onClick={() => onToggleActive(row.original)}
                    >
                        <Power
                            className={`h-4 w-4 ${
                                row.original.is_active
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                        />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        title="Hapus Staff"
                        onClick={() => onDelete(row.original)}
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            ),
        },
    ];
}
