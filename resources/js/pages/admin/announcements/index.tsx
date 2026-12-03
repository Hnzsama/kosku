import { Head, router } from '@inertiajs/react';
import {
    ChevronLeft,
    ChevronRight,
    Megaphone,
    Plus,
    Search,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import AnnouncementController from '@/actions/App/Http/Controllers/Admin/AnnouncementController';
import { ConfirmDialog } from '@/components/kosku/confirm-dialog';
import type { PaginatedData } from '@/components/kosku/data-table';
import { EmptyState } from '@/components/kosku/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useDebouncedValue } from '@/hooks/use-debounce';
import { index as announcementsIndex } from '@/routes/admin/announcements';
import { AnnouncementCard } from './components/announcement-card';
import { AnnouncementFormSheet } from './components/announcement-form-sheet';
import type {
    AnnouncementFilters,
    AnnouncementItem,
    RoomTargetOption,
} from './types';

export default function AnnouncementsIndex({
    announcements,
    floors,
    rooms,
    filters,
}: {
    announcements: PaginatedData<AnnouncementItem>;
    floors: number[];
    rooms: RoomTargetOption[];
    filters: AnnouncementFilters;
}) {
    const [searchInput, setSearchInput] = useState(filters.search ?? '');
    const debouncedSearch = useDebouncedValue(searchInput, 350);
    const isInitialMount = useRef(true);

    const [formOpen, setFormOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<AnnouncementItem | null>(
        null,
    );
    const [deletingItem, setDeletingItem] = useState<AnnouncementItem | null>(
        null,
    );
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        setSearchInput(filters.search ?? '');
    }, [filters.search]);

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }

        if (debouncedSearch !== (filters.search ?? '')) {
            handleQueryChange({
                ...filters,
                search: debouncedSearch || undefined,
                page: 1,
            });
        }
    }, [debouncedSearch]);

    const handleQueryChange = (nextQuery: AnnouncementFilters) => {
        router.get(
            announcementsIndex().url,
            {
                search: nextQuery.search,
                target_audience:
                    nextQuery.target_audience &&
                    nextQuery.target_audience !== 'all_filter'
                        ? nextQuery.target_audience
                        : undefined,
                page: nextQuery.page,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleTogglePin = (item: AnnouncementItem) => {
        router.post(
            AnnouncementController.togglePin(item.id).url,
            {},
            { preserveScroll: true },
        );
    };

    const handleDelete = () => {
        if (!deletingItem) {
            return;
        }

        setIsDeleting(true);
        router.delete(AnnouncementController.destroy(deletingItem.id).url, {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
                setDeletingItem(null);
            },
        });
    };

    return (
        <>
            <Head title="Pengumuman Kos" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight">
                            Pengumuman Kos
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Publikasikan informasi resmi untuk seluruh penghuni,
                            lantai tertentu, atau kamar pilihan.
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
                        Buat Pengumuman
                    </Button>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative w-full sm:max-w-xs">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Cari judul atau isi pengumuman..."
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

                    <Select
                        value={filters.target_audience ?? 'all_filter'}
                        onValueChange={(value) =>
                            handleQueryChange({
                                ...filters,
                                target_audience: value,
                                page: 1,
                            })
                        }
                    >
                        <SelectTrigger className="w-[175px]">
                            <SelectValue placeholder="Target Audiens" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all_filter">
                                Semua Target
                            </SelectItem>
                            <SelectItem value="all">Semua Penghuni</SelectItem>
                            <SelectItem value="floor">
                                Lantai Tertentu
                            </SelectItem>
                            <SelectItem value="specific_rooms">
                                Kamar Tertentu
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {announcements.data.length === 0 ? (
                    <EmptyState
                        icon={Megaphone}
                        title="Belum ada pengumuman"
                        description="Buat pengumuman pertama agar penghuni selalu mendapat info terbaru."
                    />
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {announcements.data.map((item) => (
                            <AnnouncementCard
                                key={item.id}
                                announcement={item}
                                rooms={rooms}
                                onTogglePin={handleTogglePin}
                                onEdit={(ann) => {
                                    setEditingItem(ann);
                                    setFormOpen(true);
                                }}
                                onDelete={(ann) => setDeletingItem(ann)}
                            />
                        ))}
                    </div>
                )}

                {announcements.last_page > 1 && (
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>
                            Menampilkan {announcements.from ?? 0}–
                            {announcements.to ?? 0} dari {announcements.total}{' '}
                            pengumuman
                        </span>
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={announcements.current_page <= 1}
                                onClick={() =>
                                    handleQueryChange({
                                        ...filters,
                                        page: announcements.current_page - 1,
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
                                disabled={
                                    announcements.current_page >=
                                    announcements.last_page
                                }
                                onClick={() =>
                                    handleQueryChange({
                                        ...filters,
                                        page: announcements.current_page + 1,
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

            <AnnouncementFormSheet
                open={formOpen}
                onOpenChange={setFormOpen}
                editingItem={editingItem}
                floors={floors}
                rooms={rooms}
            />

            <ConfirmDialog
                open={deletingItem !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeletingItem(null);
                    }
                }}
                title="Hapus Pengumuman?"
                description={`Pengumuman "${deletingItem?.title ?? ''}" akan dihapus permanen.`}
                confirmLabel="Hapus"
                processing={isDeleting}
                onConfirm={handleDelete}
            />
        </>
    );
}

AnnouncementsIndex.layout = {
    breadcrumbs: [{ title: 'Pengumuman', href: announcementsIndex() }],
};
