import { router, useForm } from '@inertiajs/react';
import { Wallet } from 'lucide-react';
import { useEffect } from 'react';
import ExpenseController from '@/actions/App/Http/Controllers/Admin/ExpenseController';
import InputError from '@/components/input-error';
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
import type { ExpenseCategoryValue, ExpenseItem } from '../types';
import { EXPENSE_CATEGORY_LABELS } from '../types';

export function ExpenseFormSheet({
    open,
    onOpenChange,
    editingItem,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingItem: ExpenseItem | null;
}) {
    const today = new Date().toISOString().slice(0, 10);

    const form = useForm<{
        category: ExpenseCategoryValue;
        title: string;
        amount: number;
        expense_date: string;
        receipt: File | null;
        notes: string;
    }>({
        category: 'electricity',
        title: '',
        amount: 0,
        expense_date: today,
        receipt: null,
        notes: '',
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        if (editingItem) {
            form.setData({
                category: editingItem.category,
                title: editingItem.title,
                amount: editingItem.amount,
                expense_date: editingItem.expense_date.slice(0, 10),
                receipt: null,
                notes: editingItem.notes ?? '',
            });
        } else {
            form.setData({
                category: 'electricity',
                title: '',
                amount: 0,
                expense_date: today,
                receipt: null,
                notes: '',
            });
        }
        form.clearErrors();
    }, [open, editingItem]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingItem) {
            router.post(
                ExpenseController.update(editingItem.id).url,
                {
                    ...form.data,
                    _method: 'put',
                },
                {
                    forceFormData: true,
                    preserveScroll: true,
                    onSuccess: () => onOpenChange(false),
                    onError: (errors) =>
                        form.setError(
                            errors as Record<keyof typeof form.data, string>,
                        ),
                },
            );
            return;
        }

        form.post(ExpenseController.store().url, {
            forceFormData: true,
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
                                <Wallet className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>
                                    {editingItem
                                        ? 'Edit Pengeluaran'
                                        : 'Catat Pengeluaran Operasional'}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    Otomatis masuk ke perhitungan arus kas
                                    bersih Owner.
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Kategori</Label>
                                <Select
                                    value={form.data.category}
                                    onValueChange={(val) =>
                                        form.setData(
                                            'category',
                                            val as ExpenseCategoryValue,
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {Object.entries(
                                            EXPENSE_CATEGORY_LABELS,
                                        ).map(([value, label]) => (
                                            <SelectItem
                                                key={value}
                                                value={value}
                                            >
                                                {label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={form.errors.category} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="expense-date">Tanggal</Label>
                                <DatePicker
                                    id="expense-date"
                                    value={form.data.expense_date}
                                    onChange={(val) =>
                                        form.setData('expense_date', val)
                                    }
                                />
                                <InputError
                                    message={form.errors.expense_date}
                                />
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="expense-title">
                                Judul / Keperluan
                            </Label>
                            <Input
                                id="expense-title"
                                value={form.data.title}
                                onChange={(e) =>
                                    form.setData('title', e.target.value)
                                }
                                placeholder="Contoh: Token Listrik Lantai 2"
                                required
                            />
                            <InputError message={form.errors.title} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="expense-amount">Nominal (Rp)</Label>
                            <Input
                                id="expense-amount"
                                type="number"
                                min={1}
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

                        <Separator />

                        <div className="grid gap-2">
                            <Label htmlFor="expense-receipt">
                                Foto Nota / Struk{' '}
                                <span className="font-normal text-muted-foreground">
                                    (opsional, maks 5 MB)
                                </span>
                            </Label>
                            <Input
                                id="expense-receipt"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(e) =>
                                    form.setData(
                                        'receipt',
                                        e.target.files?.[0] ?? null,
                                    )
                                }
                            />
                            <InputError message={form.errors.receipt} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="expense-notes">
                                Catatan{' '}
                                <span className="font-normal text-muted-foreground">
                                    (opsional)
                                </span>
                            </Label>
                            <Textarea
                                id="expense-notes"
                                value={form.data.notes}
                                onChange={(e) =>
                                    form.setData('notes', e.target.value)
                                }
                                placeholder="Detail tambahan..."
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
                        <Button type="submit" disabled={form.processing}>
                            {form.processing
                                ? 'Menyimpan...'
                                : editingItem
                                  ? 'Simpan Perubahan'
                                  : 'Simpan Pengeluaran'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
