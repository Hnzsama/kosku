import { useForm } from '@inertiajs/react';
import { CalendarPlus } from 'lucide-react';
import { useEffect } from 'react';
import LeaseController from '@/actions/App/Http/Controllers/Admin/LeaseController';
import InputError from '@/components/input-error';
import { Combobox } from '@/components/kosku/combobox';
import { DatePicker } from '@/components/kosku/date-picker';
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
import { formatRupiah } from '@/lib/format';
import type { AvailableRoomOption, TenantOption } from '../types';

export function BookingSheet({
    open,
    onOpenChange,
    availableRooms,
    tenants,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    availableRooms: AvailableRoomOption[];
    tenants: TenantOption[];
}) {
    const today = new Date().toISOString().slice(0, 10);

    const form = useForm<{
        room_id: string;
        tenant_id: string;
        booking_date: string;
        check_in_date: string;
        due_day: number;
        monthly_rent: number;
        deposit_amount: number;
        dp_amount: number;
    }>({
        room_id: '',
        tenant_id: '',
        booking_date: today,
        check_in_date: today,
        due_day: 5,
        monthly_rent: 0,
        deposit_amount: 0,
        dp_amount: 300_000,
    });

    const handleRoomSelect = (roomId: string) => {
        const room = availableRooms.find((r) => String(r.id) === roomId);
        form.setData((prev) => ({
            ...prev,
            room_id: roomId,
            monthly_rent:
                room?.monthly_price ??
                room?.room_type.base_monthly_price ??
                prev.monthly_rent,
            deposit_amount:
                room?.room_type.deposit_amount ?? prev.deposit_amount,
        }));
    };

    useEffect(() => {
        if (!open) {
            return;
        }
        const firstRoom = availableRooms[0];
        form.setData({
            room_id: firstRoom ? String(firstRoom.id) : '',
            tenant_id: tenants[0] ? String(tenants[0].id) : '',
            booking_date: today,
            check_in_date: today,
            due_day: 5,
            monthly_rent:
                firstRoom?.monthly_price ??
                firstRoom?.room_type.base_monthly_price ??
                0,
            deposit_amount: firstRoom?.room_type.deposit_amount ?? 0,
            dp_amount: 300_000,
        });
        form.clearErrors();
    }, [open]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.submit(LeaseController.storeBooking(), {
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
                                <CalendarPlus className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>Booking Kamar / DP</SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    Kunci kamar kosong untuk calon penghuni dan
                                    terbitkan tagihan DP.
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
                        <div className="space-y-4">
                            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                Kamar &amp; Calon Penghuni
                            </div>

                            <div className="grid gap-2">
                                <Label>Pilih Kamar Kosong</Label>
                                <Combobox
                                    value={form.data.room_id}
                                    onChange={handleRoomSelect}
                                    placeholder="Pilih kamar tersedia"
                                    searchPlaceholder="Cari kode atau tipe kamar..."
                                    emptyText="Kamar kosong tidak ditemukan."
                                    options={availableRooms.map((room) => ({
                                        value: String(room.id),
                                        label: `${room.code} — ${room.room_type.name}`,
                                        description: formatRupiah(
                                            room.monthly_price ??
                                                room.room_type
                                                    .base_monthly_price,
                                        ),
                                    }))}
                                />
                                <InputError message={form.errors.room_id} />
                            </div>

                            <div className="grid gap-2">
                                <Label>Pilih Penghuni</Label>
                                <Combobox
                                    value={form.data.tenant_id}
                                    onChange={(val) =>
                                        form.setData('tenant_id', val)
                                    }
                                    placeholder="Pilih penghuni terdaftar"
                                    searchPlaceholder="Cari nama, no. HP, atau email..."
                                    emptyText="Penghuni tidak ditemukan."
                                    options={tenants.map((tenant) => ({
                                        value: String(tenant.id),
                                        label: tenant.user.name,
                                        description:
                                            tenant.user.phone ??
                                            tenant.user.email,
                                    }))}
                                />
                                <InputError message={form.errors.tenant_id} />
                            </div>
                        </div>

                        <Separator />

                        <div className="space-y-4">
                            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                Jadwal &amp; Nominal
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="booking-date">
                                        Tanggal Booking
                                    </Label>
                                    <DatePicker
                                        id="booking-date"
                                        value={form.data.booking_date}
                                        onChange={(val) =>
                                            form.setData('booking_date', val)
                                        }
                                    />
                                    <InputError
                                        message={form.errors.booking_date}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="booking-checkin">
                                        Rencana Check-in
                                    </Label>
                                    <DatePicker
                                        id="booking-checkin"
                                        value={form.data.check_in_date}
                                        onChange={(val) =>
                                            form.setData('check_in_date', val)
                                        }
                                    />
                                    <InputError
                                        message={form.errors.check_in_date}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="booking-rent">
                                        Tarif Sewa / Bulan
                                    </Label>
                                    <Input
                                        id="booking-rent"
                                        type="number"
                                        min={0}
                                        step={1000}
                                        value={form.data.monthly_rent}
                                        onChange={(e) =>
                                            form.setData(
                                                'monthly_rent',
                                                Number(e.target.value),
                                            )
                                        }
                                        required
                                    />
                                    <p className="text-xs text-muted-foreground tabular-nums">
                                        {formatRupiah(form.data.monthly_rent)}
                                    </p>
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="booking-dp">
                                        Nominal Tagihan DP
                                    </Label>
                                    <Input
                                        id="booking-dp"
                                        type="number"
                                        min={0}
                                        step={1000}
                                        value={form.data.dp_amount}
                                        onChange={(e) =>
                                            form.setData(
                                                'dp_amount',
                                                Number(e.target.value),
                                            )
                                        }
                                        required
                                    />
                                    <p className="text-xs text-muted-foreground tabular-nums">
                                        {formatRupiah(form.data.dp_amount)}
                                    </p>
                                </div>
                            </div>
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
                        <Button
                            type="submit"
                            disabled={
                                form.processing ||
                                availableRooms.length === 0 ||
                                tenants.length === 0
                            }
                        >
                            {form.processing ? 'Memproses...' : 'Buat Booking'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
