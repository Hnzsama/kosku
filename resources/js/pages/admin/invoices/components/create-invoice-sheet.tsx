import { useForm } from '@inertiajs/react';
import { FilePlus2 } from 'lucide-react';
import { useEffect } from 'react';
import InvoiceController from '@/actions/App/Http/Controllers/Admin/InvoiceController';
import InputError from '@/components/input-error';
import { Combobox } from '@/components/kosku/combobox';
import { DatePicker } from '@/components/kosku/date-picker';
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
import type { ActiveLeaseOption, InvoiceItem } from '../types';

export function CreateInvoiceSheet({
    open,
    onOpenChange,
    activeLeases,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    activeLeases: ActiveLeaseOption[];
}) {
    const today = new Date().toISOString().slice(0, 10);

    const form = useForm<{
        lease_id: string;
        type: InvoiceItem['type'];
        amount: number;
        due_date: string;
        notes: string;
    }>({
        lease_id: '',
        type: 'other',
        amount: 50_000,
        due_date: today,
        notes: '',
    });

    useEffect(() => {
        if (!open) {
            return;
        }
        form.setData({
            lease_id: activeLeases[0] ? String(activeLeases[0].id) : '',
            type: 'other',
            amount: 50_000,
            due_date: today,
            notes: '',
        });
        form.clearErrors();
    }, [open]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            lease_id: Number(data.lease_id),
        }));
        form.submit(InvoiceController.store(), {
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
                                <FilePlus2 className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>Buat Tagihan Manual</SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    Terbitkan tagihan tambahan atau denda untuk
                                    penghuni aktif.
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                        <div className="grid gap-2">
                            <Label>Kontrak / Kamar Penghuni</Label>
                            <Combobox
                                value={form.data.lease_id}
                                onChange={(val) => form.setData('lease_id', val)}
                                placeholder="Pilih kontrak aktif"
                                searchPlaceholder="Cari kamar atau nama penghuni..."
                                emptyText="Kontrak tidak ditemukan."
                                options={activeLeases.map((lease) => ({
                                    value: String(lease.id),
                                    label: `${lease.room.code} — ${lease.tenant.user.name}`,
                                }))}
                            />
                            <InputError message={form.errors.lease_id} />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Jenis Tagihan</Label>
                                <Select
                                    value={form.data.type}
                                    onValueChange={(val) =>
                                        form.setData(
                                            'type',
                                            val as InvoiceItem['type'],
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="other">
                                            Tambahan / Lainnya
                                        </SelectItem>
                                        <SelectItem value="penalty">
                                            Denda
                                        </SelectItem>
                                        <SelectItem value="deposit">
                                            Deposit
                                        </SelectItem>
                                        <SelectItem value="monthly_rent">
                                            Sewa Bulanan
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="invoice-due-date">
                                    Jatuh Tempo
                                </Label>
                                <DatePicker
                                    id="invoice-due-date"
                                    value={form.data.due_date}
                                    onChange={(val) =>
                                        form.setData('due_date', val)
                                    }
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="invoice-amount">Nominal (Rp)</Label>
                            <Input
                                id="invoice-amount"
                                type="number"
                                min={1000}
                                step={1000}
                                value={form.data.amount}
                                onChange={(e) =>
                                    form.setData(
                                        'amount',
                                        Number(e.target.value),
                                    )
                                }
                                required
                            />
                            <p className="text-xs text-muted-foreground tabular-nums">
                                {formatRupiah(form.data.amount)}
                            </p>
                            <InputError message={form.errors.amount} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="invoice-notes">Keterangan</Label>
                            <Textarea
                                id="invoice-notes"
                                value={form.data.notes}
                                onChange={(e) =>
                                    form.setData('notes', e.target.value)
                                }
                                placeholder="Contoh: Biaya parkir tambahan / denda keterlambatan..."
                                className="min-h-20 resize-none"
                            />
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
                                form.processing || activeLeases.length === 0
                            }
                        >
                            {form.processing
                                ? 'Menyimpan...'
                                : 'Terbitkan Tagihan'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
