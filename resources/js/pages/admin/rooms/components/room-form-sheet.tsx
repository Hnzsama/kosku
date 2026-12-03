import { router, useForm } from '@inertiajs/react';
import { BedDouble } from 'lucide-react';
import { useEffect } from 'react';
import RoomController from '@/actions/App/Http/Controllers/Admin/RoomController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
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
import { formatRupiah } from '@/lib/format';
import type { RoomItem, RoomTypeOption } from '../types';

export function RoomFormSheet({
    open,
    onOpenChange,
    editingRoom,
    roomTypes,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingRoom: RoomItem | null;
    roomTypes: RoomTypeOption[];
}) {
    const form = useForm<{
        room_type_id: string;
        code: string;
        floor: string | number;
        monthly_price: string | number;
        status: RoomItem['status'];
        notes: string;
    }>({
        room_type_id: roomTypes[0] ? String(roomTypes[0].id) : '',
        code: '',
        floor: 1,
        monthly_price: '',
        status: 'available',
        notes: '',
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        if (editingRoom) {
            form.setData({
                room_type_id: String(editingRoom.room_type_id),
                code: editingRoom.code,
                floor: editingRoom.floor,
                monthly_price: editingRoom.monthly_price ?? '',
                status: editingRoom.status,
                notes: editingRoom.notes ?? '',
            });
        } else {
            form.setData({
                room_type_id: roomTypes[0] ? String(roomTypes[0].id) : '',
                code: '',
                floor: 1,
                monthly_price: '',
                status: 'available',
                notes: '',
            });
        }
        form.clearErrors();
    }, [open, editingRoom]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const payload = {
            ...form.data,
            room_type_id: Number(form.data.room_type_id),
            floor: Number(form.data.floor),
            monthly_price:
                form.data.monthly_price === ''
                    ? null
                    : Number(form.data.monthly_price),
        };

        if (editingRoom) {
            router.put(RoomController.update(editingRoom.id).url, payload, {
                preserveScroll: true,
                onSuccess: () => onOpenChange(false),
                onError: (errors) =>
                    form.setError(
                        errors as Record<keyof typeof form.data, string>,
                    ),
            });
            return;
        }

        router.post(RoomController.store().url, payload, {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
            onError: (errors) =>
                form.setError(
                    errors as Record<keyof typeof form.data, string>,
                ),
        });
    };

    const selectedType = roomTypes.find(
        (type) => String(type.id) === form.data.room_type_id,
    );
    const effectivePricePreview =
        form.data.monthly_price !== ''
            ? Number(form.data.monthly_price)
            : (selectedType?.base_monthly_price ?? 0);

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
                                <BedDouble className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>
                                    {editingRoom
                                        ? `Edit Kamar ${editingRoom.code}`
                                        : 'Tambah Unit Kamar'}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    Atur kode kamar, tipe, lantai, dan override
                                    tarif sewa jika berbeda.
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
                        <div className="space-y-4">
                            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                Identitas Unit
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="room-code">
                                        Kode Kamar
                                    </Label>
                                    <Input
                                        id="room-code"
                                        value={form.data.code}
                                        onChange={(e) =>
                                            form.setData('code', e.target.value)
                                        }
                                        placeholder="Contoh: A-101"
                                        required
                                    />
                                    <InputError message={form.errors.code} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="room-floor">Lantai</Label>
                                    <Input
                                        id="room-floor"
                                        type="number"
                                        min={1}
                                        max={50}
                                        value={form.data.floor}
                                        onChange={(e) =>
                                            form.setData(
                                                'floor',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.floor} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label>Tipe Kamar</Label>
                                    <Select
                                        value={form.data.room_type_id}
                                        onValueChange={(value) =>
                                            form.setData('room_type_id', value)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih tipe kamar" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {roomTypes.map((rt) => (
                                                <SelectItem
                                                    key={rt.id}
                                                    value={String(rt.id)}
                                                >
                                                    {rt.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={form.errors.room_type_id}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label>Status Kamar</Label>
                                    <Select
                                        value={form.data.status}
                                        onValueChange={(value) =>
                                            form.setData(
                                                'status',
                                                value as RoomItem['status'],
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="available">
                                                Kosong
                                            </SelectItem>
                                            <SelectItem value="occupied">
                                                Terisi
                                            </SelectItem>
                                            <SelectItem value="booked">
                                                Booked / DP
                                            </SelectItem>
                                            <SelectItem value="maintenance">
                                                Maintenance
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <InputError message={form.errors.status} />
                                </div>
                            </div>
                        </div>

                        <Separator />

                        <div className="space-y-4">
                            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                Tarif &amp; Catatan
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="room-monthly-price">
                                    Override Tarif Bulanan{' '}
                                    <span className="font-normal text-muted-foreground">
                                        (opsional)
                                    </span>
                                </Label>
                                <Input
                                    id="room-monthly-price"
                                    type="number"
                                    min={0}
                                    step={1000}
                                    value={form.data.monthly_price}
                                    onChange={(e) =>
                                        form.setData(
                                            'monthly_price',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Kosongkan untuk ikut tarif tipe kamar"
                                />
                                <p className="text-xs text-muted-foreground tabular-nums">
                                    Tarif efektif:{' '}
                                    <span className="font-medium text-foreground">
                                        {formatRupiah(effectivePricePreview)}
                                    </span>{' '}
                                    / bulan
                                </p>
                                <InputError
                                    message={form.errors.monthly_price}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="room-notes">
                                    Catatan{' '}
                                    <span className="font-normal text-muted-foreground">
                                        (opsional)
                                    </span>
                                </Label>
                                <Textarea
                                    id="room-notes"
                                    value={form.data.notes}
                                    onChange={(e) =>
                                        form.setData('notes', e.target.value)
                                    }
                                    placeholder="Contoh: Kamar pojok dekat tangga, jendela hadap taman..."
                                    className="min-h-20 resize-none"
                                />
                                <InputError message={form.errors.notes} />
                            </div>
                        </div>
                    </div>

                    <SheetFooter className="border-t bg-muted/20 px-6 py-4 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Batal
                        </Button>
                        <Button type="submit">
                            {editingRoom ? 'Simpan Perubahan' : 'Simpan Kamar'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
