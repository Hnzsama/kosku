import { useForm } from '@inertiajs/react';
import { AlertTriangle, LogOut } from 'lucide-react';
import { useEffect } from 'react';
import LeaseController from '@/actions/App/Http/Controllers/Admin/LeaseController';
import InputError from '@/components/input-error';
import { DatePicker } from '@/components/kosku/date-picker';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import type { LeaseItem } from '../types';

export function CheckOutSheet({
    lease,
    onClose,
}: {
    lease: LeaseItem | null;
    onClose: () => void;
}) {
    const today = new Date().toISOString().slice(0, 10);

    const form = useForm<{
        end_date: string;
        deposit_deduction: number;
        deposit_notes: string;
        room_status_after: 'available' | 'maintenance';
    }>({
        end_date: today,
        deposit_deduction: 0,
        deposit_notes: '',
        room_status_after: 'available',
    });

    useEffect(() => {
        if (!lease) {
            return;
        }
        form.setData({
            end_date: today,
            deposit_deduction: 0,
            deposit_notes: '',
            room_status_after: 'available',
        });
        form.clearErrors();
    }, [lease]);

    const depositPaid = lease?.deposit_paid ?? 0;
    const deduction = Math.max(0, Number(form.data.deposit_deduction) || 0);
    const refundPreview = Math.max(0, depositPaid - deduction);
    const excessCharge = Math.max(0, deduction - depositPaid);

    const unpaidTotal =
        lease?.invoices.reduce(
            (sum, inv) => sum + (inv.total_amount - inv.paid_amount),
            0,
        ) ?? 0;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!lease) {
            return;
        }

        form.submit(LeaseController.checkOut(lease.id), {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    return (
        <Sheet
            open={lease !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <SheetContent className="w-full gap-0 p-0 sm:max-w-lg">
                <form
                    onSubmit={handleSubmit}
                    className="flex h-full flex-col overflow-hidden"
                >
                    <SheetHeader className="border-b px-6 py-5">
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <LogOut className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>
                                    Check-out Kamar {lease?.room.code}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    Penghuni: {lease?.tenant.user.name}
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
                        {unpaidTotal > 0 && (
                            <Alert variant="destructive">
                                <AlertTriangle className="size-4" />
                                <AlertTitle>Masih Ada Tunggakan</AlertTitle>
                                <AlertDescription>
                                    Terdapat {lease?.invoices.length} tagihan
                                    belum lunas senilai{' '}
                                    <span className="font-semibold">
                                        {formatRupiah(unpaidTotal)}
                                    </span>
                                    . Anda dapat memasukkannya ke potongan
                                    deposit di bawah.
                                </AlertDescription>
                            </Alert>
                        )}

                        <div className="space-y-4">
                            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                Penyelesaian Kontrak &amp; Kamar
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="checkout-date">
                                        Tanggal Check-out
                                    </Label>
                                    <DatePicker
                                        id="checkout-date"
                                        value={form.data.end_date}
                                        onChange={(val) =>
                                            form.setData('end_date', val)
                                        }
                                    />
                                    <InputError message={form.errors.end_date} />
                                </div>

                                <div className="grid gap-2">
                                    <Label>Status Kamar Setelah Keluar</Label>
                                    <Select
                                        value={form.data.room_status_after}
                                        onValueChange={(val) =>
                                            form.setData(
                                                'room_status_after',
                                                val as
                                                    | 'available'
                                                    | 'maintenance',
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="available">
                                                Kosong (Siap Huni)
                                            </SelectItem>
                                            <SelectItem value="maintenance">
                                                Maintenance (Perlu Perbaikan)
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>

                        <Separator />

                        <div className="space-y-4">
                            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                Perhitungan Deposit
                            </div>

                            <div className="grid grid-cols-3 gap-3 rounded-xl border bg-muted/20 p-4 text-sm">
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Deposit Dibayar
                                    </div>
                                    <div className="mt-0.5 font-semibold tabular-nums">
                                        {formatRupiah(depositPaid)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Potongan
                                    </div>
                                    <div className="mt-0.5 font-semibold text-amber-600 tabular-nums dark:text-amber-400">
                                        {formatRupiah(deduction)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Dikembalikan
                                    </div>
                                    <div className="mt-0.5 font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                                        {formatRupiah(refundPreview)}
                                    </div>
                                </div>
                            </div>

                            {excessCharge > 0 && (
                                <p className="text-xs text-rose-600 dark:text-rose-400">
                                    Potongan melebihi deposit. Selisih{' '}
                                    {formatRupiah(excessCharge)} akan
                                    diterbitkan sebagai tagihan tambahan.
                                </p>
                            )}

                            <div className="grid gap-2">
                                <Label htmlFor="deposit-deduction">
                                    Nominal Potongan Deposit (Rp)
                                </Label>
                                <Input
                                    id="deposit-deduction"
                                    type="number"
                                    min={0}
                                    step={1000}
                                    value={form.data.deposit_deduction}
                                    onChange={(e) =>
                                        form.setData(
                                            'deposit_deduction',
                                            Number(e.target.value),
                                        )
                                    }
                                    required
                                />
                                <InputError
                                    message={form.errors.deposit_deduction}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="deposit-notes">
                                    Catatan Kerusakan / Deposit
                                </Label>
                                <Textarea
                                    id="deposit-notes"
                                    value={form.data.deposit_notes}
                                    onChange={(e) =>
                                        form.setData(
                                            'deposit_notes',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Contoh: Biaya cuci AC, kunci hilang, atau kamar bersih tanpa potongan..."
                                    className="min-h-20 resize-none"
                                />
                            </div>
                        </div>
                    </div>

                    <SheetFooter className="border-t bg-muted/20 px-6 py-4 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={form.processing}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing
                                ? 'Memproses...'
                                : 'Selesaikan Check-out'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
