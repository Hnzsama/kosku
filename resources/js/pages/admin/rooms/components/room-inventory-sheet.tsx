import { router, useForm } from '@inertiajs/react';
import { Package, Plus, Trash2 } from 'lucide-react';
import RoomInventoryController from '@/actions/App/Http/Controllers/Admin/RoomInventoryController';
import InputError from '@/components/input-error';
import { EmptyState } from '@/components/kosku/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import type { InventoryItem, RoomItem } from '../types';
import { CONDITION_LABELS } from '../types';

export function RoomInventorySheet({
    room,
    onClose,
}: {
    room: RoomItem | null;
    onClose: () => void;
}) {
    const form = useForm<{
        item_name: string;
        quantity: number;
        condition: InventoryItem['condition'];
        notes: string;
    }>({
        item_name: '',
        quantity: 1,
        condition: 'good',
        notes: '',
    });

    const handleAddInventory = (e: React.FormEvent) => {
        e.preventDefault();
        if (!room) {
            return;
        }

        form.submit(RoomInventoryController.store(room.id), {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    const handleConditionChange = (
        item: InventoryItem,
        condition: InventoryItem['condition'],
    ) => {
        if (!room) {
            return;
        }

        router.put(
            RoomInventoryController.update({
                room: room.id,
                inventory: item.id,
            }).url,
            {
                item_name: item.item_name,
                quantity: item.quantity,
                condition,
                notes: item.notes,
            },
            { preserveScroll: true },
        );
    };

    const handleDelete = (item: InventoryItem) => {
        if (!room) {
            return;
        }

        router.delete(
            RoomInventoryController.destroy({
                room: room.id,
                inventory: item.id,
            }).url,
            { preserveScroll: true },
        );
    };

    return (
        <Sheet
            open={room !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <SheetContent className="w-full gap-0 p-0 sm:max-w-lg">
                <div className="flex h-full flex-col overflow-hidden">
                    <SheetHeader className="border-b px-6 py-5">
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Package className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>
                                    Inventaris Kamar {room?.code}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    Daftar aset barang di dalam kamar untuk
                                    acuan check-in &amp; check-out.
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
                        <form
                            onSubmit={handleAddInventory}
                            className="space-y-3 rounded-xl border bg-muted/20 p-4"
                        >
                            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                Tambah Barang Inventaris
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div className="sm:col-span-2">
                                    <Input
                                        value={form.data.item_name}
                                        onChange={(e) =>
                                            form.setData(
                                                'item_name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Nama barang (misal: Remote AC)"
                                        required
                                    />
                                </div>
                                <div>
                                    <Input
                                        type="number"
                                        min={1}
                                        max={100}
                                        value={form.data.quantity}
                                        onChange={(e) =>
                                            form.setData(
                                                'quantity',
                                                Number(e.target.value),
                                            )
                                        }
                                        required
                                    />
                                </div>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <Select
                                    value={form.data.condition}
                                    onValueChange={(value) =>
                                        form.setData(
                                            'condition',
                                            value as InventoryItem['condition'],
                                        )
                                    }
                                >
                                    <SelectTrigger className="w-[140px]">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="good">
                                            Kondisi: Baik
                                        </SelectItem>
                                        <SelectItem value="fair">
                                            Kondisi: Cukup
                                        </SelectItem>
                                        <SelectItem value="damaged">
                                            Kondisi: Rusak
                                        </SelectItem>
                                    </SelectContent>
                                </Select>

                                <Button
                                    type="submit"
                                    size="sm"
                                    disabled={form.processing}
                                >
                                    <Plus className="mr-1.5 size-4" />
                                    Tambah
                                </Button>
                            </div>
                            <InputError message={form.errors.item_name} />
                        </form>

                        <Separator />

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Daftar Barang
                                </span>
                                <Badge variant="outline">
                                    {room?.inventories.length ?? 0} item
                                </Badge>
                            </div>

                            {room && room.inventories.length === 0 ? (
                                <EmptyState
                                    icon={Package}
                                    title="Belum ada inventaris"
                                    description="Tambahkan barang inventaris kamar melalui form di atas."
                                />
                            ) : (
                                <div className="space-y-2">
                                    {room?.inventories.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex items-center justify-between gap-3 rounded-lg border p-3"
                                        >
                                            <div className="min-w-0">
                                                <div className="truncate text-sm font-medium">
                                                    {item.item_name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    Jumlah: {item.quantity} •{' '}
                                                    {
                                                        CONDITION_LABELS[
                                                            item.condition
                                                        ]
                                                    }
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <Select
                                                    value={item.condition}
                                                    onValueChange={(value) =>
                                                        handleConditionChange(
                                                            item,
                                                            value as InventoryItem['condition'],
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger className="h-8 w-[105px] text-xs">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="good">
                                                            Baik
                                                        </SelectItem>
                                                        <SelectItem value="fair">
                                                            Cukup
                                                        </SelectItem>
                                                        <SelectItem value="damaged">
                                                            Rusak
                                                        </SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 text-muted-foreground hover:text-destructive"
                                                    onClick={() =>
                                                        handleDelete(item)
                                                    }
                                                    aria-label={`Hapus ${item.item_name}`}
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <SheetFooter className="border-t bg-muted/20 px-6 py-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Tutup
                        </Button>
                    </SheetFooter>
                </div>
            </SheetContent>
        </Sheet>
    );
}
