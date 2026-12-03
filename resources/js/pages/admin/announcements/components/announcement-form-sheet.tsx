import { useForm } from '@inertiajs/react';
import { Megaphone } from 'lucide-react';
import { useEffect } from 'react';
import AnnouncementController from '@/actions/App/Http/Controllers/Admin/AnnouncementController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import type {
    AnnouncementAudienceValue,
    AnnouncementItem,
    RoomTargetOption,
} from '../types';

export function AnnouncementFormSheet({
    open,
    onOpenChange,
    editingItem,
    floors,
    rooms,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingItem: AnnouncementItem | null;
    floors: number[];
    rooms: RoomTargetOption[];
}) {
    const form = useForm<{
        title: string;
        body: string;
        target_audience: AnnouncementAudienceValue;
        target_meta: {
            floors: number[];
            room_ids: number[];
        };
        is_pinned: boolean;
    }>({
        title: '',
        body: '',
        target_audience: 'all',
        target_meta: { floors: [], room_ids: [] },
        is_pinned: false,
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        if (editingItem) {
            form.setData({
                title: editingItem.title,
                body: editingItem.body,
                target_audience: editingItem.target_audience,
                target_meta: {
                    floors: editingItem.target_meta?.floors ?? [],
                    room_ids: editingItem.target_meta?.room_ids ?? [],
                },
                is_pinned: editingItem.is_pinned,
            });
        } else {
            form.reset();
            form.setData('target_meta', { floors: [], room_ids: [] });
        }
        form.clearErrors();
    }, [open, editingItem]);

    const toggleFloor = (floor: number) => {
        const current = form.data.target_meta.floors;
        const next = current.includes(floor)
            ? current.filter((f) => f !== floor)
            : [...current, floor];
        form.setData('target_meta', { ...form.data.target_meta, floors: next });
    };

    const toggleRoom = (roomId: number) => {
        const current = form.data.target_meta.room_ids;
        const next = current.includes(roomId)
            ? current.filter((id) => id !== roomId)
            : [...current, roomId];
        form.setData('target_meta', {
            ...form.data.target_meta,
            room_ids: next,
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingItem) {
            form.submit(AnnouncementController.update(editingItem.id), {
                preserveScroll: true,
                onSuccess: () => onOpenChange(false),
            });
            return;
        }

        form.submit(AnnouncementController.store(), {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        });
    };

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="w-full gap-0 p-0 sm:max-w-lg">
                <form
                    onSubmit={handleSubmit}
                    className="flex h-full flex-col overflow-hidden"
                >
                    <SheetHeader className="border-b px-6 py-5">
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Megaphone className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>
                                    {editingItem
                                        ? 'Edit Pengumuman'
                                        : 'Buat Pengumuman Kos'}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    Informasi akan langsung tampil di Portal
                                    Penghuni sesuai target audiens.
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                        <div className="grid gap-2">
                            <Label htmlFor="announcement-title">
                                Judul Pengumuman
                            </Label>
                            <Input
                                id="announcement-title"
                                value={form.data.title}
                                onChange={(e) =>
                                    form.setData('title', e.target.value)
                                }
                                placeholder="Contoh: Jadwal Pembersihan Toren Air"
                                required
                            />
                            <InputError message={form.errors.title} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="announcement-body">
                                Isi Pengumuman
                            </Label>
                            <Textarea
                                id="announcement-body"
                                value={form.data.body}
                                onChange={(e) =>
                                    form.setData('body', e.target.value)
                                }
                                placeholder="Tulis detail pengumuman untuk penghuni..."
                                className="min-h-32 resize-none"
                                required
                            />
                            <InputError message={form.errors.body} />
                        </div>

                        <Separator />

                        <div className="grid gap-2">
                            <Label>Target Audiens</Label>
                            <Select
                                value={form.data.target_audience}
                                onValueChange={(val) =>
                                    form.setData(
                                        'target_audience',
                                        val as AnnouncementAudienceValue,
                                    )
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Semua Penghuni
                                    </SelectItem>
                                    <SelectItem value="floor">
                                        Lantai Tertentu
                                    </SelectItem>
                                    <SelectItem value="specific_rooms">
                                        Kamar Tertentu
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {form.data.target_audience === 'floor' && (
                            <div className="space-y-2">
                                <Label>Pilih Lantai</Label>
                                <div className="flex flex-wrap gap-2">
                                    {floors.map((floor) => {
                                        const selected =
                                            form.data.target_meta.floors.includes(
                                                floor,
                                            );
                                        return (
                                            <Button
                                                key={floor}
                                                type="button"
                                                size="sm"
                                                variant={
                                                    selected
                                                        ? 'secondary'
                                                        : 'outline'
                                                }
                                                onClick={() =>
                                                    toggleFloor(floor)
                                                }
                                            >
                                                Lantai {floor}
                                            </Button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {form.data.target_audience === 'specific_rooms' && (
                            <div className="space-y-2">
                                <Label>Pilih Kamar</Label>
                                <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto rounded-lg border p-3">
                                    {rooms.map((room) => {
                                        const selected =
                                            form.data.target_meta.room_ids.includes(
                                                room.id,
                                            );
                                        return (
                                            <Button
                                                key={room.id}
                                                type="button"
                                                size="sm"
                                                variant={
                                                    selected
                                                        ? 'secondary'
                                                        : 'outline'
                                                }
                                                className="h-7 px-2.5 text-xs"
                                                onClick={() =>
                                                    toggleRoom(room.id)
                                                }
                                            >
                                                {room.code}
                                            </Button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <div className="flex items-center space-x-2 rounded-lg border bg-muted/20 p-3">
                            <Checkbox
                                id="announcement-pinned"
                                checked={form.data.is_pinned}
                                onCheckedChange={(checked) =>
                                    form.setData('is_pinned', Boolean(checked))
                                }
                            />
                            <Label htmlFor="announcement-pinned">
                                Sematkan di bagian atas Portal Penghuni
                            </Label>
                        </div>
                    </div>

                    <SheetFooter className="border-t bg-muted/20 px-6 py-4 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={form.processing}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing
                                ? 'Menyimpan...'
                                : editingItem
                                  ? 'Simpan Perubahan'
                                  : 'Publikasikan'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
