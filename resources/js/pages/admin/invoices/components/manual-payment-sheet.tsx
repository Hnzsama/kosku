import { useForm } from '@inertiajs/react';
import { Banknote } from 'lucide-react';
import { useEffect } from 'react';
import InvoiceController from '@/actions/App/Http/Controllers/Admin/InvoiceController';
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
import type { InvoiceItem } from '../types';

export function ManualPaymentSheet({
    invoice,
    onClose,
}: {
    invoice: InvoiceItem | null;
    onClose: () => void;
}) {
    const remaining = invoice
        ? Math.max(0, invoice.total_amount - invoice.paid_amount)
        : 0;

    const form = useForm<{
        method: 'cash' | 'bank_transfer';
        amount: number;
        notes: string;
    }>({
        method: 'cash',
        amount: 0,
        notes: '',
    });

    useEffect(() => {
        if (!invoice) {
            return;
        }

        form.setData({
            method: 'cash',
            amount: Math.max(0, invoice.total_amount - invoice.paid_amount),
            notes: '',
        });
        form.clearErrors();
    }, [invoice]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!invoice) {
            return;
        }

        form.submit(InvoiceController.recordPayment(invoice.id), {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    return (
        <Sheet
            open={invoice !== null}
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
                                <Banknote className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>Catat Pembayaran Manual</SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    {invoice?.invoice_number} •{' '}
                                    {invoice?.tenant.user.name}
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
                        <div className="grid grid-cols-2 gap-4 rounded-xl border bg-muted/20 p-4 text-sm">
                            <div>
                                <div className="text-xs text-muted-foreground">
                                    Total Tagihan
                                </div>
                                <div className="mt-0.5 font-semibold tabular-nums">
                                    {formatRupiah(invoice?.total_amount)}
                                </div>
                            </div>
                            <div>
                                <div className="text-xs text-muted-foreground">
                                    Sisa Tagihan
                                </div>
                                <div className="mt-0.5 font-semibold text-amber-600 tabular-nums dark:text-amber-400">
                                    {formatRupiah(remaining)}
                                </div>
                            </div>
                        </div>

                        <Separator />

                        <div className="space-y-4">
                            <div className="grid gap-2">
                                <Label>Metode Pembayaran</Label>
                                <Select
                                    value={form.data.method}
                                    onValueChange={(val) =>
                                        form.setData(
                                            'method',
                                            val as 'cash' | 'bank_transfer',
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="cash">
                                            Tunai (Cash)
                                        </SelectItem>
                                        <SelectItem value="bank_transfer">
                                            Transfer Bank Langsung
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                                <InputError message={form.errors.method} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="manual-payment-amount">
                                    Nominal Dibayar (Rp)
                                </Label>
                                <Input
                                    id="manual-payment-amount"
                                    type="number"
                                    min={1}
                                    max={remaining}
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
                                <Label htmlFor="manual-payment-notes">
                                    Catatan / No. Referensi
                                </Label>
                                <Textarea
                                    id="manual-payment-notes"
                                    value={form.data.notes}
                                    onChange={(e) =>
                                        form.setData('notes', e.target.value)
                                    }
                                    placeholder="Contoh: Diterima tunai di pos penjaga / Transfer BCA..."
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
                                ? 'Menyimpan...'
                                : 'Simpan Pembayaran'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
