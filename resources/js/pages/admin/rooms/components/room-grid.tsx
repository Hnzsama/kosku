import {
    BedDouble,
    ChevronLeft,
    ChevronRight,
    Images,
    Package,
    Pencil,
    Search,
    Trash2,
    UserRound,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { PaginatedData } from '@/components/kosku/data-table';
import { EmptyState } from '@/components/kosku/empty-state';
import { StatusBadge } from '@/components/kosku/status-badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useDebouncedValue } from '@/hooks/use-debounce';
import { formatRupiah } from '@/lib/format';
import type { RoomFilters, RoomItem } from '../types';
import { getActiveTenantName, getEffectiveRoomPrice } from '../types';

export function RoomGrid({
    rooms,
    filters,
    isOwner,
    filtersSlot,
    onQueryChange,
    onOpenInventory,
    onOpenImages,
    onEdit,
    onDelete,
}: {
    rooms: PaginatedData<RoomItem>;
    filters: RoomFilters;
    isOwner: boolean;
    filtersSlot: React.ReactNode;
    onQueryChange: (nextQuery: RoomFilters) => void;
    onOpenInventory: (roomId: number) => void;
    onOpenImages: (roomId: number) => void;
    onEdit: (room: RoomItem) => void;
    onDelete: (room: RoomItem) => void;
}) {
    const [searchInput, setSearchInput] = useState(filters.search ?? '');
    const debouncedSearch = useDebouncedValue(searchInput, 350);
    const isInitialMount = useRef(true);

    useEffect(() => {
        setSearchInput(filters.search ?? '');
    }, [filters.search]);

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }

        if (debouncedSearch !== (filters.search ?? '')) {
            onQueryChange({
                ...filters,
                search: debouncedSearch || undefined,
                page: 1,
            });
        }
    }, [debouncedSearch]);

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Cari kode kamar atau tipe..."
                        className="pr-9 pl-9"
                    />
                    {searchInput && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute top-1/2 right-1 size-7 -translate-y-1/2"
                            onClick={() => setSearchInput('')}
                            aria-label="Hapus pencarian"
                        >
                            <X className="size-3.5" />
                        </Button>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {filtersSlot}
                </div>
            </div>

            {rooms.data.length === 0 ? (
                <EmptyState
                    icon={BedDouble}
                    title="Unit kamar tidak ditemukan"
                    description="Ubah filter pencarian atau tambahkan unit kamar baru."
                />
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {rooms.data.map((room) => {
                        const tenantName = getActiveTenantName(room);
                        return (
                            <Card
                                key={room.id}
                                className="flex flex-col justify-between border-border/70 transition-colors hover:border-foreground/25"
                            >
                                <CardHeader className="pb-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <CardTitle className="text-lg">
                                                {room.code}
                                            </CardTitle>
                                            <p className="text-xs text-muted-foreground">
                                                Lantai {room.floor} •{' '}
                                                {room.room_type.name}
                                            </p>
                                        </div>
                                        <StatusBadge
                                            domain="room"
                                            status={room.status}
                                        />
                                    </div>
                                </CardHeader>

                                <CardContent className="space-y-2.5 pb-3 text-sm">
                                    <div className="font-semibold tabular-nums">
                                        {formatRupiah(
                                            getEffectiveRoomPrice(room),
                                        )}
                                        <span className="text-xs font-normal text-muted-foreground">
                                            {' '}
                                            / bulan
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <UserRound className="size-3.5 shrink-0" />
                                        <span className="truncate">
                                            {tenantName ?? 'Belum ada penghuni'}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <Package className="size-3.5 shrink-0" />
                                        <span>
                                            {room.inventories.length} barang
                                            inventaris
                                        </span>
                                    </div>
                                </CardContent>

                                <CardFooter className="flex items-center justify-between gap-2 border-t pt-3">
                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                onOpenInventory(room.id)
                                            }
                                        >
                                            <Package className="mr-1.5 size-3.5" />
                                            Inventaris
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                onOpenImages(room.id)
                                            }
                                        >
                                            <Images className="mr-1.5 size-3.5" />
                                            Foto ({room.images?.length ?? 0})
                                        </Button>
                                    </div>

                                    <div className="flex items-center gap-1">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => onEdit(room)}
                                            aria-label={`Edit kamar ${room.code}`}
                                        >
                                            <Pencil className="size-4" />
                                        </Button>
                                        {isOwner && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="text-muted-foreground hover:text-destructive"
                                                onClick={() => onDelete(room)}
                                                aria-label={`Hapus kamar ${room.code}`}
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        )}
                                    </div>
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>
            )}

            {rooms.last_page > 1 && (
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>
                        Menampilkan {rooms.from ?? 0}–{rooms.to ?? 0} dari{' '}
                        {rooms.total} kamar
                    </span>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={rooms.current_page <= 1}
                            onClick={() =>
                                onQueryChange({
                                    ...filters,
                                    page: rooms.current_page - 1,
                                })
                            }
                        >
                            <ChevronLeft className="mr-1 size-4" />
                            Sebelumnya
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={rooms.current_page >= rooms.last_page}
                            onClick={() =>
                                onQueryChange({
                                    ...filters,
                                    page: rooms.current_page + 1,
                                })
                            }
                        >
                            Berikutnya
                            <ChevronRight className="ml-1 size-4" />
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
