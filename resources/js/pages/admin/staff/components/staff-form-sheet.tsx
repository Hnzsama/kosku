import { useForm } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import { useEffect } from 'react';
import StaffController from '@/actions/App/Http/Controllers/Admin/StaffController';
import InputError from '@/components/input-error';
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
import { Spinner } from '@/components/ui/spinner';
import type { StaffUser } from '../types';

interface StaffFormSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    staff: StaffUser | null;
}

export function StaffFormSheet({
    open,
    onOpenChange,
    staff,
}: StaffFormSheetProps) {
    const isEditing = staff !== null;

    const { data, setData, post, patch, processing, errors, reset, clearErrors } =
        useForm({
            name: '',
            email: '',
            phone: '',
            password: '',
            password_confirmation: '',
            is_active: true,
        });

    useEffect(() => {
        if (!open) {
            return;
        }
        clearErrors();
        if (staff) {
            setData({
                name: staff.name,
                email: staff.email,
                phone: staff.phone ?? '',
                password: '',
                password_confirmation: '',
                is_active: staff.is_active,
            });
        } else {
            reset();
            setData('is_active', true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, staff]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        };

        if (isEditing && staff) {
            patch(StaffController.update.url(staff.id), options);
        } else {
            post(StaffController.store.url(), options);
        }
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
                                <ShieldCheck className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>
                                    {isEditing
                                        ? 'Edit Akun Staff'
                                        : 'Tambah Akun Staff'}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    {isEditing
                                        ? 'Perbarui data penjaga kos atau reset password.'
                                        : 'Buat akun baru untuk penjaga kos (operasional harian).'}
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
                        <div className="grid gap-2">
                            <Label htmlFor="staff-name">Nama Lengkap</Label>
                            <Input
                                id="staff-name"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Contoh: Budi Santoso"
                                required
                            />
                            <InputError message={errors.name} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="staff-email">Email Login</Label>
                            <Input
                                id="staff-email"
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder="staff@kosku.id"
                                required
                            />
                            <InputError message={errors.email} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="staff-phone">
                                No. WhatsApp / HP{' '}
                                <span className="font-normal text-muted-foreground">
                                    (opsional)
                                </span>
                            </Label>
                            <Input
                                id="staff-phone"
                                value={data.phone}
                                onChange={(e) => setData('phone', e.target.value)}
                                placeholder="0812xxxxxxxx"
                            />
                            <InputError message={errors.phone} />
                        </div>

                        <Separator />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="staff-password">
                                    {isEditing
                                        ? 'Password Baru'
                                        : 'Password'}
                                </Label>
                                <Input
                                    id="staff-password"
                                    type="password"
                                    value={data.password}
                                    onChange={(e) =>
                                        setData('password', e.target.value)
                                    }
                                    placeholder={
                                        isEditing
                                            ? 'Kosongkan jika tetap'
                                            : 'Min. 8 karakter'
                                    }
                                    required={!isEditing}
                                />
                                <InputError message={errors.password} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="staff-password-confirmation">
                                    Konfirmasi Password
                                </Label>
                                <Input
                                    id="staff-password-confirmation"
                                    type="password"
                                    value={data.password_confirmation}
                                    onChange={(e) =>
                                        setData(
                                            'password_confirmation',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Ulangi password"
                                    required={!isEditing || data.password.length > 0}
                                />
                            </div>
                        </div>

                        <label
                            htmlFor="staff-active"
                            className="flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors hover:bg-muted/30"
                        >
                            <Checkbox
                                id="staff-active"
                                className="mt-0.5"
                                checked={data.is_active}
                                onCheckedChange={(checked) =>
                                    setData('is_active', checked === true)
                                }
                            />
                            <div className="flex flex-col gap-0.5">
                                <span className="text-sm font-medium">
                                    Akun Aktif
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    Staff aktif dapat login dan mengelola operasional harian.
                                </span>
                            </div>
                        </label>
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
                            {isEditing ? 'Simpan Perubahan' : 'Buat Akun Staff'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
