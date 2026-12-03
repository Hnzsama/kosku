import { useForm } from '@inertiajs/react';
import { Layers, Plus, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import RoomTypeController from '@/actions/App/Http/Controllers/Admin/RoomTypeController';
import InputError from '@/components/input-error';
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
import { Textarea } from '@/components/ui/textarea';
import { formatRupiah } from '@/lib/format';
import type { RoomTypeItem } from '../types';
import { SUGGESTED_FACILITIES } from '../types';

export function RoomTypeFormSheet({
    open,
    onOpenChange,
    editingItem,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingItem: RoomTypeItem | null;
}) {
    const [facilityInput, setFacilityInput] = useState('');

    const form = useForm<{
        name: string;
        description: string;
        base_monthly_price: string | number;
        deposit_amount: string | number;
        facilities: string[];
    }>({
        name: '',
        description: '',
        base_monthly_price: '',
        deposit_amount: 0,
        facilities: [],
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        if (editingItem) {
            form.setData({
                name: editingItem.name,
                description: editingItem.description ?? '',
                base_monthly_price: editingItem.base_monthly_price,
                deposit_amount: editingItem.deposit_amount,
                facilities: editingItem.facilities ?? [],
            });
        } else {
            form.reset();
        }
        form.clearErrors();
        setFacilityInput('');
    }, [open, editingItem]);

    const addFacility = () => {
        const trimmed = facilityInput.trim();
        if (!trimmed || form.data.facilities.includes(trimmed)) {
            setFacilityInput('');
            return;
        }
        form.setData('facilities', [...form.data.facilities, trimmed]);
        setFacilityInput('');
    };

    const removeFacility = (facility: string) => {
        form.setData(
            'facilities',
            form.data.facilities.filter((item) => item !== facility),
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingItem) {
            form.submit(RoomTypeController.update(editingItem.id), {
                preserveScroll: true,
                onSuccess: () => onOpenChange(false),
            });
            return;
        }

        form.submit(RoomTypeController.store(), {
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
                                <Layers className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>
                                    {editingItem
                                        ? 'Edit Tipe Kamar'
                                        : 'Tambah Tipe Kamar'}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    Perubahan tarif dasar tidak otomatis
                                    mengubah kontrak aktif.
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
                        <div className="space-y-4">
                            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                Informasi Utama
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="room-type-name">
                                    Nama Tipe Kamar
                                </Label>
                                <Input
                                    id="room-type-name"
                                    value={form.data.name}
                                    onChange={(e) =>
                                        form.setData('name', e.target.value)
                                    }
                                    placeholder="Contoh: Deluxe AC"
                                    required
                                />
                                <InputError message={form.errors.name} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="description">
                                    Deskripsi{' '}
                                    <span className="font-normal text-muted-foreground">
                                        (opsional)
                                    </span>
                                </Label>
                                <Textarea
                                    id="description"
                                    value={form.data.description}
                                    onChange={(e) =>
                                        form.setData(
                                            'description',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Keterangan singkat tipe kamar..."
                                    className="min-h-20 resize-none"
                                />
                                <InputError message={form.errors.description} />
                            </div>
                        </div>

                        <Separator />

                        <div className="space-y-4">
                            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                Tarif &amp; Jaminan
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="base_monthly_price">
                                        Harga Sewa / Bulan
                                    </Label>
                                    <Input
                                        id="base_monthly_price"
                                        type="number"
                                        min={0}
                                        step={1000}
                                        value={form.data.base_monthly_price}
                                        onChange={(e) =>
                                            form.setData(
                                                'base_monthly_price',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="1500000"
                                        required
                                    />
                                    <p className="text-xs text-muted-foreground tabular-nums">
                                        {formatRupiah(
                                            form.data.base_monthly_price || 0,
                                        )}{' '}
                                        / bulan
                                    </p>
                                    <InputError
                                        message={form.errors.base_monthly_price}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="deposit_amount">
                                        Default Deposit
                                    </Label>
                                    <Input
                                        id="deposit_amount"
                                        type="number"
                                        min={0}
                                        step={1000}
                                        value={form.data.deposit_amount}
                                        onChange={(e) =>
                                            form.setData(
                                                'deposit_amount',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="500000"
                                        required
                                    />
                                    <p className="text-xs text-muted-foreground tabular-nums">
                                        {formatRupiah(
                                            form.data.deposit_amount || 0,
                                        )}
                                    </p>
                                    <InputError
                                        message={form.errors.deposit_amount}
                                    />
                                </div>
                            </div>
                        </div>

                        <Separator />

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Fasilitas Standar
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    {form.data.facilities.length} dipilih
                                </span>
                            </div>

                            <div className="flex gap-2">
                                <Input
                                    id="facility-input"
                                    value={facilityInput}
                                    onChange={(e) =>
                                        setFacilityInput(e.target.value)
                                    }
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            addFacility();
                                        }
                                    }}
                                    placeholder="Ketik fasilitas lalu tekan Enter..."
                                />
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={addFacility}
                                >
                                    Tambah
                                </Button>
                            </div>

                            {form.data.facilities.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 rounded-lg border bg-muted/30 p-3">
                                    {form.data.facilities.map((facility) => (
                                        <Badge
                                            key={facility}
                                            variant="secondary"
                                            className="gap-1 pr-1"
                                        >
                                            <span>{facility}</span>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-4 rounded-full p-0 hover:bg-transparent"
                                                onClick={() =>
                                                    removeFacility(facility)
                                                }
                                                aria-label={`Hapus fasilitas ${facility}`}
                                            >
                                                <X className="size-3" />
                                            </Button>
                                        </Badge>
                                    ))}
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Sparkles className="size-3" />
                                    <span>Pilih cepat:</span>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {SUGGESTED_FACILITIES.filter(
                                        (item) =>
                                            !form.data.facilities.includes(
                                                item,
                                            ),
                                    ).map((suggestion) => (
                                        <Button
                                            key={suggestion}
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-7 px-2.5 text-xs"
                                            onClick={() =>
                                                form.setData('facilities', [
                                                    ...form.data.facilities,
                                                    suggestion,
                                                ])
                                            }
                                        >
                                            <Plus className="mr-1 size-3" />
                                            {suggestion}
                                        </Button>
                                    ))}
                                </div>
                            </div>

                            <InputError message={form.errors.facilities} />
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
                                  : 'Simpan Tipe Kamar'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
