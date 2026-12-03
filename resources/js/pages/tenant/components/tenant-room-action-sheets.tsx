import { useForm } from '@inertiajs/react';
import {
    CalendarCheck,
    CalendarClock,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Package,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import TenantPortalController from '@/actions/App/Http/Controllers/Tenant/TenantPortalController';
import InputError from '@/components/input-error';
import { DatePicker } from '@/components/kosku/date-picker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import type { TenantRoomItem } from '../types';

function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

interface VisitSheetProps {
    room: TenantRoomItem | null;
    onOpenChange: (open: boolean) => void;
}

export function TenantVisitSheet({ room, onOpenChange }: VisitSheetProps) {
    const today = new Date().toISOString().slice(0, 10);

    const { data, setData, post, processing, errors, reset, clearErrors } =
        useForm({
            preferred_date: today,
            preferred_time: '10:00',
            notes: '',
        });

    useEffect(() => {
        if (room) {
            clearErrors();
            reset();
            setData('preferred_date', today);
            setData('preferred_time', '10:00');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [room]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!room) {
            return;
        }
        post(TenantPortalController.scheduleVisit.url(room.id), {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        });
    };

    return (
        <Sheet open={room !== null} onOpenChange={onOpenChange}>
            <SheetContent className="w-full gap-0 p-0 sm:max-w-md">
                <form
                    onSubmit={handleSubmit}
                    className="flex h-full flex-col overflow-hidden"
                >
                    <SheetHeader className="border-b px-6 py-5">
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <CalendarClock className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>
                                    Jadwalkan Kunjungan Kamar {room?.code}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    {room?.room_type_name} · Pengelola akan menyetujui atau memberi jadwal alternatif.
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
                        <div className="grid gap-2">
                            <Label>Tanggal Kunjungan</Label>
                            <DatePicker
                                value={data.preferred_date}
                                onChange={(val) =>
                                    setData('preferred_date', val)
                                }
                            />
                            <InputError message={errors.preferred_date} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="visit-time">
                                Perkiraan Jam Kunjungan
                            </Label>
                            <Input
                                id="visit-time"
                                value={data.preferred_time}
                                onChange={(e) =>
                                    setData('preferred_time', e.target.value)
                                }
                                placeholder="Contoh: 10:00 WIB"
                                required
                            />
                            <InputError message={errors.preferred_time} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="visit-notes">
                                Catatan{' '}
                                <span className="font-normal text-muted-foreground">
                                    (opsional)
                                </span>
                            </Label>
                            <Textarea
                                id="visit-notes"
                                rows={3}
                                value={data.notes}
                                onChange={(e) =>
                                    setData('notes', e.target.value)
                                }
                                placeholder="Mis. ingin cek pencahayaan & parkir motor..."
                            />
                        </div>
                    </div>

                    <SheetFooter className="border-t bg-muted/20 px-6 py-4 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={processing}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing && <Spinner data-icon="inline-start" />}
                            Kirim Jadwal
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}

interface BookSheetProps {
    room: TenantRoomItem | null;
    onOpenChange: (open: boolean) => void;
}

export function TenantBookSheet({ room, onOpenChange }: BookSheetProps) {
    const today = new Date().toISOString().slice(0, 10);

    const { data, setData, post, processing, errors, reset, clearErrors } =
        useForm({
            check_in_date: today,
            notes: '',
        });

    useEffect(() => {
        if (room) {
            clearErrors();
            reset();
            setData('check_in_date', today);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [room]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!room) {
            return;
        }
        post(TenantPortalController.bookRoom.url(room.id), {
            onSuccess: () => onOpenChange(false),
        });
    };

    const dpAmount = room
        ? room.deposit_amount > 0
            ? room.deposit_amount
            : room.monthly_price
        : 0;

    return (
        <Sheet open={room !== null} onOpenChange={onOpenChange}>
            <SheetContent className="w-full gap-0 p-0 sm:max-w-md">
                <form
                    onSubmit={handleSubmit}
                    className="flex h-full flex-col overflow-hidden"
                >
                    <SheetHeader className="border-b px-6 py-5">
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <CalendarCheck className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>
                                    Booking Kamar {room?.code}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    {room?.room_type_name} · Lantai {room?.floor}
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
                        {room && (
                            <div className="flex flex-col gap-2 rounded-xl border bg-muted/30 p-4 text-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">
                                        Tarif Bulanan
                                    </span>
                                    <span className="font-semibold tabular-nums">
                                        {formatRupiah(room.monthly_price)}
                                    </span>
                                </div>
                                <Separator />
                                <div className="flex items-center justify-between font-semibold">
                                    <span>Tagihan DP Booking</span>
                                    <span className="text-primary tabular-nums">
                                        {formatRupiah(dpAmount)}
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Setelah booking dibuat, Anda akan langsung diarahkan ke halaman pembayaran DP (QRIS / VA BCA / VA BRI).
                                </p>
                            </div>
                        )}

                        <div className="grid gap-2">
                            <Label>Rencana Tanggal Masuk (Check-in)</Label>
                            <DatePicker
                                value={data.check_in_date}
                                onChange={(val) => setData('check_in_date', val)}
                            />
                            <InputError message={errors.check_in_date} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="book-notes">
                                Catatan{' '}
                                <span className="font-normal text-muted-foreground">
                                    (opsional)
                                </span>
                            </Label>
                            <Textarea
                                id="book-notes"
                                rows={3}
                                value={data.notes}
                                onChange={(e) =>
                                    setData('notes', e.target.value)
                                }
                                placeholder="Catatan tambahan untuk pengelola..."
                            />
                        </div>
                    </div>

                    <SheetFooter className="border-t bg-muted/20 px-6 py-4 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={processing}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing && <Spinner data-icon="inline-start" />}
                            Booking & Bayar DP
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}

interface RoomDetailSheetProps {
    room: TenantRoomItem | null;
    onOpenChange: (open: boolean) => void;
    onRequestVisit: (room: TenantRoomItem) => void;
    onRequestBook: (room: TenantRoomItem) => void;
}

const INVENTORY_CONDITION_LABELS: Record<string, string> = {
    good: 'Baik',
    fair: 'Cukup',
    damaged: 'Perlu Perbaikan',
};

const ROOM_STATUS_LABELS: Record<TenantRoomItem['status'], string> = {
    available: 'Tersedia',
    booked: 'Booked',
    occupied: 'Terisi',
    maintenance: 'Perbaikan',
};

export function TenantRoomDetailSheet({
    room,
    onOpenChange,
    onRequestVisit,
    onRequestBook,
}: RoomDetailSheetProps) {
    const [photoIndex, setPhotoIndex] = useState(0);

    useEffect(() => {
        if (room) {
            setPhotoIndex(0);
        }
    }, [room]);

    if (!room) {
        return null;
    }

    const totalImages = room.images.length;
    const activeImage = totalImages > 0 ? room.images[photoIndex % totalImages] : null;

    return (
        <Sheet open={!!room} onOpenChange={onOpenChange}>
            <SheetContent className="flex flex-col gap-0 overflow-y-auto p-0 sm:max-w-lg">
                <SheetHeader className="border-b px-6 py-5">
                    <div className="flex items-center justify-between gap-2 pr-6">
                        <SheetTitle>Detail Kamar {room.code}</SheetTitle>
                        <Badge
                            variant={
                                room.status === 'available'
                                    ? 'default'
                                    : room.status === 'maintenance'
                                      ? 'destructive'
                                      : 'secondary'
                            }
                        >
                            {ROOM_STATUS_LABELS[room.status]}
                        </Badge>
                    </div>
                    <SheetDescription>
                        {room.room_type_name} · Lantai {room.floor}
                    </SheetDescription>
                </SheetHeader>

                <div className="flex flex-1 flex-col gap-5 px-6 py-5">
                    {activeImage && (
                        <div className="relative aspect-[3/2] w-full overflow-hidden rounded-lg border bg-muted">
                            <img
                                src={activeImage.url}
                                alt={`Foto Kamar ${room.code}`}
                                className="size-full object-cover"
                            />
                            {totalImages > 1 && (
                                <>
                                    <button
                                        type="button"
                                        aria-label="Foto sebelumnya"
                                        onClick={() =>
                                            setPhotoIndex(
                                                (prev) =>
                                                    (prev - 1 + totalImages) %
                                                    totalImages,
                                            )
                                        }
                                        className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-black/55 p-1.5 text-white hover:bg-black/75"
                                    >
                                        <ChevronLeft className="size-4" />
                                    </button>
                                    <button
                                        type="button"
                                        aria-label="Foto berikutnya"
                                        onClick={() =>
                                            setPhotoIndex(
                                                (prev) =>
                                                    (prev + 1) % totalImages,
                                            )
                                        }
                                        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-black/55 p-1.5 text-white hover:bg-black/75"
                                    >
                                        <ChevronRight className="size-4" />
                                    </button>
                                    <span className="absolute right-2 bottom-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white">
                                        {(photoIndex % totalImages) + 1} /{' '}
                                        {totalImages}
                                    </span>
                                </>
                            )}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/20 p-3.5 text-sm">
                        <div>
                            <p className="text-xs text-muted-foreground">
                                Harga Sewa / Bulan
                            </p>
                            <p className="font-bold text-primary tabular-nums">
                                {formatRupiah(room.monthly_price)}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground">
                                Deposit Jaminan
                            </p>
                            <p className="font-semibold tabular-nums">
                                {room.deposit_amount > 0
                                    ? formatRupiah(room.deposit_amount)
                                    : 'Tidak ada deposit'}
                            </p>
                        </div>
                    </div>

                    {room.room_type_description && (
                        <div className="flex flex-col gap-1.5">
                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Deskripsi Tipe Kamar
                            </h3>
                            <p className="text-sm leading-relaxed text-foreground">
                                {room.room_type_description}
                            </p>
                        </div>
                    )}

                    {room.facilities.length > 0 && (
                        <div className="flex flex-col gap-2">
                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Fasilitas Kamar
                            </h3>
                            <div className="flex flex-wrap gap-1.5">
                                {room.facilities.map((facility) => (
                                    <Badge
                                        key={facility}
                                        variant="secondary"
                                        className="gap-1 font-normal"
                                    >
                                        <CheckCircle2 className="size-3 text-primary" />
                                        {facility}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    {room.inventories.length > 0 && (
                        <div className="flex flex-col gap-2">
                            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                <Package className="size-3.5" />
                                Perlengkapan / Inventaris di Kamar
                            </h3>
                            <div className="divide-y rounded-lg border">
                                {room.inventories.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex items-center justify-between px-3 py-2 text-xs"
                                    >
                                        <span className="font-medium">
                                            {item.item_name} (×{item.quantity})
                                        </span>
                                        <span className="text-muted-foreground">
                                            Kondisi:{' '}
                                            {INVENTORY_CONDITION_LABELS[
                                                item.condition
                                            ] ?? item.condition}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {room.notes && (
                        <div className="flex flex-col gap-1">
                            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Catatan Tambahan
                            </h3>
                            <p className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                                {room.notes}
                            </p>
                        </div>
                    )}
                </div>

                <SheetFooter className="border-t bg-muted/20 px-6 py-4 sm:flex-row sm:justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Tutup
                    </Button>
                    {room.status === 'available' && (
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    onOpenChange(false);
                                    onRequestVisit(room);
                                }}
                            >
                                <CalendarClock data-icon="inline-start" />
                                Kunjungan
                            </Button>
                            <Button
                                type="button"
                                onClick={() => {
                                    onOpenChange(false);
                                    onRequestBook(room);
                                }}
                            >
                                <CalendarCheck data-icon="inline-start" />
                                Booking
                            </Button>
                        </>
                    )}
                </SheetFooter>
            </SheetContent>
        </Sheet>
    );
}
