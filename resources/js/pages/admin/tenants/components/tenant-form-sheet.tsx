import { router, useForm } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
import { useEffect } from 'react';
import TenantController from '@/actions/App/Http/Controllers/Admin/TenantController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import type { TenantItem } from '../types';
import { OCCUPATION_OPTIONS } from '../types';

export function TenantFormSheet({
    open,
    onOpenChange,
    editingItem,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingItem: TenantItem | null;
}) {
    const form = useForm<{
        name: string;
        email: string;
        phone: string;
        password: string;
        is_active: boolean;
        nik: string;
        occupation: string;
        emergency_contact_name: string;
        emergency_contact_phone: string;
        id_card: File | null;
        notes: string;
    }>({
        name: '',
        email: '',
        phone: '',
        password: '',
        is_active: true,
        nik: '',
        occupation: 'Karyawan',
        emergency_contact_name: '',
        emergency_contact_phone: '',
        id_card: null,
        notes: '',
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        if (editingItem) {
            form.setData({
                name: editingItem.user.name,
                email: editingItem.user.email,
                phone: editingItem.user.phone ?? '',
                password: '',
                is_active: editingItem.user.is_active,
                nik: editingItem.nik ?? '',
                occupation: editingItem.occupation ?? 'Karyawan',
                emergency_contact_name:
                    editingItem.emergency_contact_name ?? '',
                emergency_contact_phone:
                    editingItem.emergency_contact_phone ?? '',
                id_card: null,
                notes: editingItem.notes ?? '',
            });
        } else {
            form.reset();
            form.setData('is_active', true);
            form.setData('occupation', 'Karyawan');
        }
        form.clearErrors();
    }, [open, editingItem]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingItem) {
            router.post(
                TenantController.update(editingItem.id).url,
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

        form.post(TenantController.store().url, {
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
                                <UserPlus className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>
                                    {editingItem
                                        ? 'Edit Data Penghuni'
                                        : 'Tambah Penghuni Baru'}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    Akun portal penghuni otomatis dibuat untuk
                                    akses tagihan &amp; komplain.
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
                        <div className="space-y-4">
                            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                Identitas &amp; Akun
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="tenant-name">
                                    Nama Lengkap
                                </Label>
                                <Input
                                    id="tenant-name"
                                    value={form.data.name}
                                    onChange={(e) =>
                                        form.setData('name', e.target.value)
                                    }
                                    placeholder="Sesuai KTP"
                                    required
                                />
                                <InputError message={form.errors.name} />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="tenant-email">Email</Label>
                                    <Input
                                        id="tenant-email"
                                        type="email"
                                        value={form.data.email}
                                        onChange={(e) =>
                                            form.setData(
                                                'email',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="nama@email.com"
                                        required
                                    />
                                    <InputError message={form.errors.email} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="tenant-phone">
                                        No. HP / WhatsApp
                                    </Label>
                                    <Input
                                        id="tenant-phone"
                                        value={form.data.phone}
                                        onChange={(e) =>
                                            form.setData(
                                                'phone',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="081234567890"
                                        required
                                    />
                                    <InputError message={form.errors.phone} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="tenant-nik">
                                        NIK (KTP){' '}
                                        <span className="font-normal text-muted-foreground">
                                            (opsional)
                                        </span>
                                    </Label>
                                    <Input
                                        id="tenant-nik"
                                        value={form.data.nik}
                                        onChange={(e) =>
                                            form.setData('nik', e.target.value)
                                        }
                                        placeholder="16 digit NIK"
                                    />
                                    <InputError message={form.errors.nik} />
                                </div>

                                <div className="grid gap-2">
                                    <Label>Pekerjaan</Label>
                                    <Select
                                        value={form.data.occupation}
                                        onValueChange={(value) =>
                                            form.setData('occupation', value)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {OCCUPATION_OPTIONS.map((job) => (
                                                <SelectItem
                                                    key={job}
                                                    value={job}
                                                >
                                                    {job}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={form.errors.occupation}
                                    />
                                </div>
                            </div>

                            {!editingItem && (
                                <div className="grid gap-2">
                                    <Label htmlFor="tenant-password">
                                        Password Awal{' '}
                                        <span className="font-normal text-muted-foreground">
                                            (opsional)
                                        </span>
                                    </Label>
                                    <Input
                                        id="tenant-password"
                                        type="password"
                                        value={form.data.password}
                                        onChange={(e) =>
                                            form.setData(
                                                'password',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Kosongkan untuk generate acak"
                                    />
                                    <InputError
                                        message={form.errors.password}
                                    />
                                </div>
                            )}

                            {editingItem && (
                                <div className="flex items-center space-x-2 pt-1">
                                    <Checkbox
                                        id="tenant-active"
                                        checked={form.data.is_active}
                                        onCheckedChange={(checked) =>
                                            form.setData(
                                                'is_active',
                                                Boolean(checked),
                                            )
                                        }
                                    />
                                    <Label htmlFor="tenant-active">
                                        Akun portal penghuni aktif
                                    </Label>
                                </div>
                            )}
                        </div>

                        <Separator />

                        <div className="space-y-4">
                            <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                Kontak Darurat &amp; Dokumen KTP
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="emergency-name">
                                        Nama Kontak Darurat
                                    </Label>
                                    <Input
                                        id="emergency-name"
                                        value={form.data.emergency_contact_name}
                                        onChange={(e) =>
                                            form.setData(
                                                'emergency_contact_name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Orang tua / wali"
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="emergency-phone">
                                        No. HP Darurat
                                    </Label>
                                    <Input
                                        id="emergency-phone"
                                        value={
                                            form.data.emergency_contact_phone
                                        }
                                        onChange={(e) =>
                                            form.setData(
                                                'emergency_contact_phone',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="0812xxxxxxxx"
                                    />
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="tenant-ktp">
                                    Foto KTP{' '}
                                    <span className="font-normal text-muted-foreground">
                                        (JPG/PNG/WebP, maks 5 MB)
                                    </span>
                                </Label>
                                <Input
                                    id="tenant-ktp"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) =>
                                        form.setData(
                                            'id_card',
                                            e.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                                <InputError message={form.errors.id_card} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="tenant-notes">
                                    Catatan{' '}
                                    <span className="font-normal text-muted-foreground">
                                        (opsional)
                                    </span>
                                </Label>
                                <Textarea
                                    id="tenant-notes"
                                    value={form.data.notes}
                                    onChange={(e) =>
                                        form.setData('notes', e.target.value)
                                    }
                                    placeholder="Catatan tambahan..."
                                    className="min-h-20 resize-none"
                                />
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
                        <Button type="submit" disabled={form.processing}>
                            {form.processing
                                ? 'Menyimpan...'
                                : editingItem
                                  ? 'Simpan Perubahan'
                                  : 'Simpan Penghuni'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
