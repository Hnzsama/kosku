import { useForm } from '@inertiajs/react';
import { LogIn, Package } from 'lucide-react';
import { useEffect } from 'react';
import LeaseController from '@/actions/App/Http/Controllers/Admin/LeaseController';
import InputError from '@/components/input-error';
import { Combobox } from '@/components/kosku/combobox';
import { DatePicker } from '@/components/kosku/date-picker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import type {
    AvailableRoomOption,
    LeaseItem,
    TenantOption,
} from '../types';

export function CheckInSheet({
    open,
    onOpenChange,
    bookingLease,
    availableRooms,
    tenants,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    bookingLease: LeaseItem | null;
    availableRooms: AvailableRoomOption[];
    tenants: TenantOption[];
}) {
    const today = new Date().toISOString().slice(0, 10);

    const form = useForm<{
        lease_id: number | null;
        room_id: string;
        tenant_id: string;
        check_in_date: string;
        due_day: number;
        end_date: string;
        monthly_rent: number;
        deposit_amount: number;
        prorate_first_month: boolean;
    }>({
        lease_id: null,
        room_id: '',
        tenant_id: '',
        check_in_date: today,
        due_day: 5,
        end_date: '',
        monthly_rent: 0,
        deposit_amount: 0,
        prorate_first_month: false,
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        if (bookingLease) {
            form.setData({
                lease_id: bookingLease.id,
                room_id: String(bookingLease.room_id),
                tenant_id: String(bookingLease.tenant_id),
                check_in_date: bookingLease.check_in_date ?? today,
                due_day: bookingLease.due_day,
                end_date: '',
                monthly_rent: bookingLease.monthly_rent,
                deposit_amount: bookingLease.deposit_amount,
                prorate_first_month: false,
            });
        } else {
            const firstRoom = availableRooms[0];
            form.setData({
                lease_id: null,
                room_id: firstRoom ? String(firstRoom.id) : '',
                tenant_id: tenants[0] ? String(tenants[0].id) : '',
                check_in_date: today,
                due_day: 5,
                end_date: '',
                monthly_rent:
                    firstRoom?.monthly_price ??
                    firstRoom?.room_type.base_monthly_price ??
                    0,
                deposit_amount: firstRoom?.room_type.deposit_amount ?? 0,
                prorate_first_month: false,
            });
        }
        form.clearErrors();
    }, [open, bookingLease]);

    const handleRoomChange = (roomId: string) => {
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

    const selectedRoomInventories = bookingLease
        ? bookingLease.room.inventories
        : (availableRooms.find((r) => String(r.id) === form.data.room_id)
              ?.inventories ?? []);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            room_id: Number(data.room_id),
            tenant_id: Number(data.tenant_id),
            end_date: data.end_date || null,
        }));
        form.submit(LeaseController.checkIn(), {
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
                                <LogIn className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>
                                    {bookingLease
                                        ? `Check-in Booking ${bookingLease.room.code}`
                                        : 'Check-in Penghuni Baru'}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    Snapshot inventaris kamar dan tagihan awal
                                    akan dibuat otomatis.
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
                        {bookingLease ? (
                            <div className="rounded-xl border bg-muted/20 p-4 text-sm">
                                <div className="font-semibold">
                                    {bookingLease.room.code} —{' '}
                                    {bookingLease.tenant.user.name}
                                </div>
                                <div className="mt-1 text-xs text-muted-foreground">
                                    Konversi dari kontrak Booking menjadi Aktif.
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="grid gap-2">
                                    <Label>Pilih Kamar Kosong</Label>
                                    <Combobox
                                        value={form.data.room_id}
                                        onChange={handleRoomChange}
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
                                    <InputError
                                        message={form.errors.tenant_id}
                                    />
                                </div>
                            </div>
                        )}

                        <Separator />

                        <div className="space-y-4">
                            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                Detail Kontrak &amp; Penagihan
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="checkin-date">
                                        Tanggal Check-in
                                    </Label>
                                    <DatePicker
                                        id="checkin-date"
                                        value={form.data.check_in_date}
                                        onChange={(val) =>
                                            form.setData('check_in_date', val)
                                        }
                                    />
                                    <InputError
                                        message={form.errors.check_in_date}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="checkin-due-day">
                                        Tanggal Jatuh Tempo (1–28)
                                    </Label>
                                    <Input
                                        id="checkin-due-day"
                                        type="number"
                                        min={1}
                                        max={28}
                                        value={form.data.due_day}
                                        onChange={(e) =>
                                            form.setData(
                                                'due_day',
                                                Number(e.target.value),
                                            )
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.due_day} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="checkin-rent">
                                        Sewa / Bulan (Rp)
                                    </Label>
                                    <Input
                                        id="checkin-rent"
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
                                    <Label htmlFor="checkin-deposit">
                                        Deposit (Rp)
                                    </Label>
                                    <Input
                                        id="checkin-deposit"
                                        type="number"
                                        min={0}
                                        step={1000}
                                        value={form.data.deposit_amount}
                                        onChange={(e) =>
                                            form.setData(
                                                'deposit_amount',
                                                Number(e.target.value),
                                            )
                                        }
                                        required
                                    />
                                    <p className="text-xs text-muted-foreground tabular-nums">
                                        {formatRupiah(form.data.deposit_amount)}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start space-x-2.5 rounded-lg border bg-muted/20 p-3">
                                <Checkbox
                                    id="prorate-first-month"
                                    checked={form.data.prorate_first_month}
                                    onCheckedChange={(checked) =>
                                        form.setData(
                                            'prorate_first_month',
                                            Boolean(checked),
                                        )
                                    }
                                />
                                <div className="grid gap-0.5 leading-none">
                                    <Label htmlFor="prorate-first-month">
                                        Hitung sewa prorata bulan pertama
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        Tagihan awal disesuaikan proporsional
                                        hingga tanggal jatuh tempo berikutnya.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <Separator />

                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    <Package className="size-3.5" />
                                    Snapshot Inventaris Awal
                                </span>
                                <Badge variant="outline">
                                    {selectedRoomInventories.length} item
                                </Badge>
                            </div>
                            {selectedRoomInventories.length === 0 ? (
                                <p className="text-xs text-muted-foreground">
                                    Kamar ini belum memiliki daftar inventaris.
                                </p>
                            ) : (
                                <div className="flex flex-wrap gap-1.5">
                                    {selectedRoomInventories.map((inv) => (
                                        <Badge key={inv.id} variant="secondary">
                                            {inv.item_name} ({inv.quantity})
                                        </Badge>
                                    ))}
                                </div>
                            )}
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
                                (!bookingLease &&
                                    (availableRooms.length === 0 ||
                                        tenants.length === 0))
                            }
                        >
                            {form.processing
                                ? 'Memproses...'
                                : 'Konfirmasi Check-in'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
