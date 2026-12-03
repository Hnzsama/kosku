import { Head, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import RoomTypeController from '@/actions/App/Http/Controllers/Admin/RoomTypeController';
import { ConfirmDialog } from '@/components/kosku/confirm-dialog';
import type { PaginatedData } from '@/components/kosku/data-table';
import { DataTable } from '@/components/kosku/data-table';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { index as roomTypesIndex } from '@/routes/admin/room-types';
import { getRoomTypeColumns } from './components/room-type-columns';
import { RoomTypeFormSheet } from './components/room-type-form-sheet';
import type { RoomTypeFilters, RoomTypeItem } from './types';

export default function RoomTypesIndex({
    roomTypes,
    filters,
}: {
    roomTypes: PaginatedData<RoomTypeItem>;
    filters: RoomTypeFilters;
}) {
    const [formOpen, setFormOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<RoomTypeItem | null>(null);
    const [deletingItem, setDeletingItem] = useState<RoomTypeItem | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleQueryChange = (nextQuery: RoomTypeFilters) => {
        router.get(
            roomTypesIndex().url,
            {
                search: nextQuery.search,
                room_filter:
                    nextQuery.room_filter && nextQuery.room_filter !== 'all'
                        ? nextQuery.room_filter
                        : undefined,
                sort: nextQuery.sort,
                direction: nextQuery.direction,
                per_page: nextQuery.per_page,
                page: nextQuery.page,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleDelete = () => {
        if (!deletingItem) {
            return;
        }

        setIsDeleting(true);
        router.delete(RoomTypeController.destroy(deletingItem.id).url, {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
                setDeletingItem(null);
            },
        });
    };

    const columns = getRoomTypeColumns({
        onEdit: (item) => {
            setEditingItem(item);
            setFormOpen(true);
        },
        onDelete: (item) => setDeletingItem(item),
    });

    return (
        <>
            <Head title="Tipe Kamar" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight">
                            Tipe Kamar
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Kelola master kategori kamar, tarif sewa bulanan,
                            deposit, dan fasilitas standar.
                        </p>
                    </div>
                    <Button
                        type="button"
                        onClick={() => {
                            setEditingItem(null);
                            setFormOpen(true);
                        }}
                    >
                        <Plus className="mr-2 size-4" />
                        Tambah Tipe Kamar
                    </Button>
                </div>

                <DataTable
                    columns={columns}
                    paginated={roomTypes}
                    query={filters}
                    searchPlaceholder="Cari nama atau deskripsi tipe..."
                    emptyTitle="Belum ada tipe kamar"
                    emptyDescription="Tambahkan tipe kamar pertama Anda (misal: Standard Non-AC, Deluxe AC)."
                    onQueryChange={(next) =>
                        handleQueryChange({
                            ...next,
                            room_filter: filters.room_filter,
                        })
                    }
                    filtersSlot={
                        <Select
                            value={filters.room_filter ?? 'all'}
                            onValueChange={(value) =>
                                handleQueryChange({
                                    ...filters,
                                    room_filter: value,
                                    page: 1,
                                })
                            }
                        >
                            <SelectTrigger className="w-[165px]">
                                <SelectValue placeholder="Filter Unit" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Tipe</SelectItem>
                                <SelectItem value="with_rooms">
                                    Memiliki Kamar
                                </SelectItem>
                                <SelectItem value="empty">
                                    Belum Ada Kamar
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    }
                />
            </div>

            <RoomTypeFormSheet
                open={formOpen}
                onOpenChange={setFormOpen}
                editingItem={editingItem}
            />

            <ConfirmDialog
                open={deletingItem !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeletingItem(null);
                    }
                }}
                title="Hapus Tipe Kamar?"
                description={
                    deletingItem && deletingItem.rooms_count > 0
                        ? `Tipe "${deletingItem.name}" masih memiliki ${deletingItem.rooms_count} unit kamar dan tidak dapat dihapus.`
                        : `Tipe "${deletingItem?.name ?? ''}" akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`
                }
                confirmLabel="Hapus"
                processing={isDeleting}
                onConfirm={handleDelete}
            />
        </>
    );
}

RoomTypesIndex.layout = {
    breadcrumbs: [{ title: 'Tipe Kamar', href: roomTypesIndex() }],
};
