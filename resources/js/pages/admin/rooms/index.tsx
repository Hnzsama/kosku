import { Head, router, usePage } from '@inertiajs/react';
import { LayoutGrid, Plus, Table2 } from 'lucide-react';
import { useState } from 'react';
import RoomController from '@/actions/App/Http/Controllers/Admin/RoomController';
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
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { index as roomsIndex } from '@/routes/admin/rooms';
import type { Auth } from '@/types';
import { getRoomColumns } from './components/room-columns';
import { RoomFormSheet } from './components/room-form-sheet';
import { RoomGrid } from './components/room-grid';
import { RoomImagesSheet } from './components/room-images-sheet';
import { RoomInventorySheet } from './components/room-inventory-sheet';
import type {
    RoomFilters,
    RoomItem,
    RoomStats,
    RoomTypeOption,
} from './types';

export default function RoomsIndex({
    rooms,
    roomTypes,
    floors,
    stats,
    filters,
}: {
    rooms: PaginatedData<RoomItem>;
    roomTypes: RoomTypeOption[];
    floors: number[];
    stats: RoomStats;
    filters: RoomFilters;
}) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const isOwner = auth.user.role === 'owner';

    const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
    const [formOpen, setFormOpen] = useState(false);
    const [editingRoom, setEditingRoom] = useState<RoomItem | null>(null);
    const [deletingRoom, setDeletingRoom] = useState<RoomItem | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const [inventoryRoomId, setInventoryRoomId] = useState<number | null>(null);
    const inventoryRoom =
        rooms.data.find((room) => room.id === inventoryRoomId) ?? null;

    const [imagesRoomId, setImagesRoomId] = useState<number | null>(null);
    const imagesRoom =
        rooms.data.find((room) => room.id === imagesRoomId) ?? null;

    const handleQueryChange = (nextQuery: RoomFilters) => {
        router.get(
            roomsIndex().url,
            {
                search: nextQuery.search,
                status:
                    nextQuery.status && nextQuery.status !== 'all'
                        ? nextQuery.status
                        : undefined,
                floor:
                    nextQuery.floor && nextQuery.floor !== 'all'
                        ? nextQuery.floor
                        : undefined,
                room_type_id:
                    nextQuery.room_type_id && nextQuery.room_type_id !== 'all'
                        ? nextQuery.room_type_id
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

    const handleDeleteRoom = () => {
        if (!deletingRoom) {
            return;
        }

        setIsDeleting(true);
        router.delete(RoomController.destroy(deletingRoom.id).url, {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
                setDeletingRoom(null);
            },
        });
    };

    const columns = getRoomColumns({
        isOwner,
        onOpenInventory: (roomId) => setInventoryRoomId(roomId),
        onOpenImages: (roomId) => setImagesRoomId(roomId),
        onEdit: (room) => {
            setEditingRoom(room);
            setFormOpen(true);
        },
        onDelete: (room) => setDeletingRoom(room),
    });

    const filterControls = (
        <>
            <Select
                value={filters.status ?? 'all'}
                onValueChange={(value) =>
                    handleQueryChange({ ...filters, status: value, page: 1 })
                }
            >
                <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Semua Status</SelectItem>
                    <SelectItem value="available">Kosong</SelectItem>
                    <SelectItem value="occupied">Terisi</SelectItem>
                    <SelectItem value="booked">Booked / DP</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                </SelectContent>
            </Select>

            <Select
                value={filters.floor ?? 'all'}
                onValueChange={(value) =>
                    handleQueryChange({ ...filters, floor: value, page: 1 })
                }
            >
                <SelectTrigger className="w-[130px]">
                    <SelectValue placeholder="Lantai" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Semua Lantai</SelectItem>
                    {floors.map((floorNum) => (
                        <SelectItem key={floorNum} value={String(floorNum)}>
                            Lantai {floorNum}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select
                value={filters.room_type_id ?? 'all'}
                onValueChange={(value) =>
                    handleQueryChange({
                        ...filters,
                        room_type_id: value,
                        page: 1,
                    })
                }
            >
                <SelectTrigger className="w-[160px]">
                    <SelectValue placeholder="Tipe Kamar" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">Semua Tipe</SelectItem>
                    {roomTypes.map((rt) => (
                        <SelectItem key={rt.id} value={String(rt.id)}>
                            {rt.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </>
    );

    return (
        <>
            <Head title="Unit Kamar" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight">
                            Unit Kamar &amp; Inventaris
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Pantau status hunian kamar per lantai dan kelola
                            aset inventaris tiap unit.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <ToggleGroup
                            type="single"
                            value={viewMode}
                            onValueChange={(val) => {
                                if (val === 'grid' || val === 'table') {
                                    setViewMode(val);
                                }
                            }}
                            variant="outline"
                        >
                            <ToggleGroupItem
                                value="grid"
                                aria-label="Tampilan Grid Kartu"
                            >
                                <LayoutGrid className="mr-1.5 size-4" />
                                Grid
                            </ToggleGroupItem>
                            <ToggleGroupItem
                                value="table"
                                aria-label="Tampilan Tabel"
                            >
                                <Table2 className="mr-1.5 size-4" />
                                Tabel
                            </ToggleGroupItem>
                        </ToggleGroup>

                        {isOwner && (
                            <Button
                                type="button"
                                onClick={() => {
                                    setEditingRoom(null);
                                    setFormOpen(true);
                                }}
                            >
                                <Plus className="mr-2 size-4" />
                                Tambah Kamar
                            </Button>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    {[
                        {
                            key: 'all',
                            label: 'Total Kamar',
                            count: stats.total,
                            dot: 'bg-foreground/70',
                        },
                        {
                            key: 'available',
                            label: 'Kosong',
                            count: stats.available,
                            dot: 'bg-emerald-500/80',
                        },
                        {
                            key: 'occupied',
                            label: 'Terisi',
                            count: stats.occupied,
                            dot: 'bg-sky-500/80',
                        },
                        {
                            key: 'booked',
                            label: 'Booked / DP',
                            count: stats.booked,
                            dot: 'bg-amber-500/80',
                        },
                        {
                            key: 'maintenance',
                            label: 'Maintenance',
                            count: stats.maintenance,
                            dot: 'bg-rose-500/80',
                        },
                    ].map((pill) => {
                        const isActive = (filters.status ?? 'all') === pill.key;
                        return (
                            <Button
                                key={pill.key}
                                type="button"
                                variant="outline"
                                className={`h-auto justify-between px-4 py-3 transition-colors ${
                                    isActive
                                        ? 'border-foreground/30 bg-muted/60'
                                        : 'border-border/60 bg-card hover:bg-muted/30'
                                }`}
                                onClick={() =>
                                    handleQueryChange({
                                        ...filters,
                                        status: pill.key,
                                        page: 1,
                                    })
                                }
                            >
                                <span className="flex items-center gap-2 text-xs font-medium">
                                    <span
                                        className={`size-2 rounded-full ${pill.dot}`}
                                    />
                                    {pill.label}
                                </span>
                                <span className="text-base font-bold tabular-nums">
                                    {pill.count}
                                </span>
                            </Button>
                        );
                    })}
                </div>

                {viewMode === 'table' ? (
                    <DataTable
                        columns={columns}
                        paginated={rooms}
                        query={filters}
                        searchPlaceholder="Cari kode kamar atau tipe..."
                        emptyTitle="Unit kamar tidak ditemukan"
                        emptyDescription="Ubah filter pencarian atau tambahkan unit kamar baru."
                        filtersSlot={filterControls}
                        onQueryChange={(next) =>
                            handleQueryChange({
                                ...next,
                                status: filters.status,
                                floor: filters.floor,
                                room_type_id: filters.room_type_id,
                            })
                        }
                    />
                ) : (
                    <RoomGrid
                        rooms={rooms}
                        filters={filters}
                        isOwner={isOwner}
                        filtersSlot={filterControls}
                        onQueryChange={handleQueryChange}
                        onOpenInventory={(roomId) => setInventoryRoomId(roomId)}
                        onOpenImages={(roomId) => setImagesRoomId(roomId)}
                        onEdit={(room) => {
                            setEditingRoom(room);
                            setFormOpen(true);
                        }}
                        onDelete={(room) => setDeletingRoom(room)}
                    />
                )}
            </div>

            <RoomFormSheet
                open={formOpen}
                onOpenChange={setFormOpen}
                editingRoom={editingRoom}
                roomTypes={roomTypes}
            />

            <RoomInventorySheet
                room={inventoryRoom}
                onClose={() => setInventoryRoomId(null)}
            />

            <RoomImagesSheet
                room={imagesRoom}
                onClose={() => setImagesRoomId(null)}
            />

            <ConfirmDialog
                open={deletingRoom !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeletingRoom(null);
                    }
                }}
                title="Hapus Unit Kamar?"
                description={`Kamar "${deletingRoom?.code ?? ''}" akan dihapus permanen. Kamar yang sudah memiliki riwayat kontrak tidak dapat dihapus.`}
                confirmLabel="Hapus Kamar"
                processing={isDeleting}
                onConfirm={handleDeleteRoom}
            />
        </>
    );
}

RoomsIndex.layout = {
    breadcrumbs: [{ title: 'Unit Kamar', href: roomsIndex() }],
};
