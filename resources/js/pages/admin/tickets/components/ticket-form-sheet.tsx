import { useForm } from '@inertiajs/react';
import { Wrench } from 'lucide-react';
import { useEffect } from 'react';
import TicketController from '@/actions/App/Http/Controllers/Admin/TicketController';
import InputError from '@/components/input-error';
import { Combobox } from '@/components/kosku/combobox';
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
import type {
    ActiveLeaseOption,
    TicketCategoryValue,
    TicketPriorityValue,
} from '../types';
import { TICKET_CATEGORY_LABELS } from '../types';

export function TicketFormSheet({
    open,
    onOpenChange,
    activeLeases,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    activeLeases: ActiveLeaseOption[];
}) {
    const form = useForm<{
        lease_id: string;
        category: TicketCategoryValue;
        priority: TicketPriorityValue;
        title: string;
        description: string;
        attachments: File[];
    }>({
        lease_id: '',
        category: 'ac',
        priority: 'medium',
        title: '',
        description: '',
        attachments: [],
    });

    useEffect(() => {
        if (!open) {
            return;
        }
        form.setData({
            lease_id: activeLeases[0] ? String(activeLeases[0].id) : '',
            category: 'ac',
            priority: 'medium',
            title: '',
            description: '',
            attachments: [],
        });
        form.clearErrors();
    }, [open]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            lease_id: Number(data.lease_id),
        }));
        form.post(TicketController.store().url, {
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
                                <Wrench className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>Buat Tiket Komplain</SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    Catat laporan kerusakan kamar dari penghuni
                                    atau temuan inspeksi.
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                        <div className="grid gap-2">
                            <Label>Kamar &amp; Penghuni</Label>
                            <Combobox
                                value={form.data.lease_id}
                                onChange={(val) => form.setData('lease_id', val)}
                                placeholder="Pilih kamar aktif"
                                searchPlaceholder="Cari kamar atau nama penghuni..."
                                emptyText="Kamar aktif tidak ditemukan."
                                options={activeLeases.map((lease) => ({
                                    value: String(lease.id),
                                    label: `${lease.room.code} — ${lease.tenant.user.name}`,
                                }))}
                            />
                            <InputError message={form.errors.lease_id} />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label>Kategori</Label>
                                <Select
                                    value={form.data.category}
                                    onValueChange={(val) =>
                                        form.setData(
                                            'category',
                                            val as TicketCategoryValue,
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {Object.entries(
                                            TICKET_CATEGORY_LABELS,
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
                            </div>

                            <div className="grid gap-2">
                                <Label>Prioritas</Label>
                                <Select
                                    value={form.data.priority}
                                    onValueChange={(val) =>
                                        form.setData(
                                            'priority',
                                            val as TicketPriorityValue,
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="low">
                                            Rendah
                                        </SelectItem>
                                        <SelectItem value="medium">
                                            Sedang
                                        </SelectItem>
                                        <SelectItem value="high">
                                            Tinggi
                                        </SelectItem>
                                        <SelectItem value="urgent">
                                            Darurat
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="ticket-title">Judul Masalah</Label>
                            <Input
                                id="ticket-title"
                                value={form.data.title}
                                onChange={(e) =>
                                    form.setData('title', e.target.value)
                                }
                                placeholder="Contoh: AC bocor menetes ke lantai"
                                required
                            />
                            <InputError message={form.errors.title} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="ticket-desc">Detail Keluhan</Label>
                            <Textarea
                                id="ticket-desc"
                                value={form.data.description}
                                onChange={(e) =>
                                    form.setData('description', e.target.value)
                                }
                                placeholder="Jelaskan kondisi kerusakan..."
                                className="min-h-24 resize-none"
                                required
                            />
                            <InputError message={form.errors.description} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="ticket-attachments">
                                Foto Lampiran{' '}
                                <span className="font-normal text-muted-foreground">
                                    (maks 3 foto, 5 MB/file)
                                </span>
                            </Label>
                            <Input
                                id="ticket-attachments"
                                type="file"
                                multiple
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(e) =>
                                    form.setData(
                                        'attachments',
                                        Array.from(e.target.files ?? []).slice(
                                            0,
                                            3,
                                        ),
                                    )
                                }
                            />
                            <InputError message={form.errors.attachments} />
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
                            {form.processing ? 'Menyimpan...' : 'Simpan Tiket'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
