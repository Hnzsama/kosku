import { useForm } from '@inertiajs/react';
import { Wrench } from 'lucide-react';
import { useEffect } from 'react';
import TenantPortalController from '@/actions/App/Http/Controllers/Tenant/TenantPortalController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectGroup,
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
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

interface TenantTicketSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const CATEGORIES = [
    { value: 'plumbing', label: 'Air & Pipa' },
    { value: 'electrical', label: 'Listrik & Lampu' },
    { value: 'ac', label: 'AC & Pendingin' },
    { value: 'furniture', label: 'Perabotan Kamar' },
    { value: 'internet', label: 'WiFi & Internet' },
    { value: 'cleanliness', label: 'Kebersihan' },
    { value: 'security', label: 'Keamanan' },
    { value: 'other', label: 'Lainnya' },
];

export function TenantTicketSheet({
    open,
    onOpenChange,
}: TenantTicketSheetProps) {
    const { data, setData, post, processing, errors, reset, clearErrors } =
        useForm({
            title: '',
            category: 'other',
            description: '',
        });

    useEffect(() => {
        if (open) {
            clearErrors();
            reset();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(TenantPortalController.storeTicket.url(), {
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
                                <SheetTitle>Ajukan Komplain / Keluhan</SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    Sampaikan kendala fasilitas kamar Anda agar segera ditangani penjaga kos.
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
                        <div className="grid gap-2">
                            <Label htmlFor="ticket-title">Judul Keluhan</Label>
                            <Input
                                id="ticket-title"
                                value={data.title}
                                onChange={(e) => setData('title', e.target.value)}
                                placeholder="Contoh: AC kamar kurang dingin"
                                required
                            />
                            <InputError message={errors.title} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="ticket-category">Kategori</Label>
                            <Select
                                value={data.category}
                                onValueChange={(val) => setData('category', val)}
                            >
                                <SelectTrigger id="ticket-category">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        {CATEGORIES.map((cat) => (
                                            <SelectItem
                                                key={cat.value}
                                                value={cat.value}
                                            >
                                                {cat.label}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                            <InputError message={errors.category} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="ticket-description">
                                Detail Kendala
                            </Label>
                            <Textarea
                                id="ticket-description"
                                rows={5}
                                value={data.description}
                                onChange={(e) =>
                                    setData('description', e.target.value)
                                }
                                placeholder="Jelaskan kondisi kendala dan kapan mulai terjadi..."
                                required
                            />
                            <InputError message={errors.description} />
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
                            Kirim Komplain
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
