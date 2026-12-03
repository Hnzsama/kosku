import { Head, router, useForm } from '@inertiajs/react';
import { KeyRound, LogOut, Save, User } from 'lucide-react';
import TenantPortalController from '@/actions/App/Http/Controllers/Tenant/TenantPortalController';
import AppearanceToggleTab from '@/components/appearance-tabs';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { logout } from '@/routes';

interface ProfileData {
    name: string;
    email: string;
    phone: string;
    occupation: string;
    emergency_contact_name: string;
    emergency_contact_phone: string;
}

interface Props {
    profile: ProfileData;
}

export default function TenantProfilePage({ profile }: Props) {
    const profileForm = useForm<ProfileData>({
        ...profile,
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const handleProfileSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        profileForm.patch(TenantPortalController.updateProfile.url(), {
            preserveScroll: true,
        });
    };

    const handlePasswordSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        passwordForm.put(TenantPortalController.updatePassword.url(), {
            preserveScroll: true,
            onSuccess: () => passwordForm.reset(),
        });
    };

    return (
        <>
            <Head title="Akun & Profil Saya" />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                        <User className="size-6 text-primary" />
                        Akun & Profil Saya
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Perbarui data diri, kontak darurat, password, dan tampilan tema Anda.
                    </p>
                </div>

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => router.post(logout.url())}
                >
                    <LogOut data-icon="inline-start" />
                    Keluar
                </Button>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-7">
                    <CardHeader>
                        <CardTitle className="text-base">
                            Informasi Pribadi & Kontak Darurat
                        </CardTitle>
                        <CardDescription>
                            Pastikan nomor HP dan kontak darurat Anda selalu aktif.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={handleProfileSubmit}
                            className="flex flex-col gap-4"
                        >
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="profile-name">
                                        Nama Lengkap
                                    </Label>
                                    <Input
                                        id="profile-name"
                                        value={profileForm.data.name}
                                        onChange={(e) =>
                                            profileForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={profileForm.errors.name}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="profile-email">Email</Label>
                                    <Input
                                        id="profile-email"
                                        type="email"
                                        value={profileForm.data.email}
                                        onChange={(e) =>
                                            profileForm.setData(
                                                'email',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={profileForm.errors.email}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="profile-phone">
                                        No. WhatsApp / HP
                                    </Label>
                                    <Input
                                        id="profile-phone"
                                        value={profileForm.data.phone}
                                        onChange={(e) =>
                                            profileForm.setData(
                                                'phone',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="0812xxxxxxxx"
                                    />
                                    <InputError
                                        message={profileForm.errors.phone}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="profile-occupation">
                                        Pekerjaan / Kampus
                                    </Label>
                                    <Input
                                        id="profile-occupation"
                                        value={profileForm.data.occupation}
                                        onChange={(e) =>
                                            profileForm.setData(
                                                'occupation',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: Karyawan / Mahasiswa"
                                    />
                                    <InputError
                                        message={profileForm.errors.occupation}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="emergency-name">
                                        Nama Kontak Darurat
                                    </Label>
                                    <Input
                                        id="emergency-name"
                                        value={
                                            profileForm.data
                                                .emergency_contact_name
                                        }
                                        onChange={(e) =>
                                            profileForm.setData(
                                                'emergency_contact_name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Orang tua / keluarga"
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="emergency-phone">
                                        No. HP Kontak Darurat
                                    </Label>
                                    <Input
                                        id="emergency-phone"
                                        value={
                                            profileForm.data
                                                .emergency_contact_phone
                                        }
                                        onChange={(e) =>
                                            profileForm.setData(
                                                'emergency_contact_phone',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="0812xxxxxxxx"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end pt-2">
                                <Button
                                    type="submit"
                                    disabled={profileForm.processing}
                                >
                                    {profileForm.processing ? (
                                        <Spinner data-icon="inline-start" />
                                    ) : (
                                        <Save data-icon="inline-start" />
                                    )}
                                    Simpan Profil
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <div className="flex flex-col gap-6 lg:col-span-5">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <KeyRound className="size-4 text-primary" />
                                Ubah Password
                            </CardTitle>
                            <CardDescription>
                                Gunakan password yang kuat untuk keamanan akun Anda.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form
                                onSubmit={handlePasswordSubmit}
                                className="flex flex-col gap-4"
                            >
                                <div className="grid gap-2">
                                    <Label htmlFor="current-password">
                                        Password Saat Ini
                                    </Label>
                                    <Input
                                        id="current-password"
                                        type="password"
                                        value={
                                            passwordForm.data.current_password
                                        }
                                        onChange={(e) =>
                                            passwordForm.setData(
                                                'current_password',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={
                                            passwordForm.errors.current_password
                                        }
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="new-password">
                                        Password Baru
                                    </Label>
                                    <Input
                                        id="new-password"
                                        type="password"
                                        value={passwordForm.data.password}
                                        onChange={(e) =>
                                            passwordForm.setData(
                                                'password',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={passwordForm.errors.password}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="confirm-password">
                                        Konfirmasi Password Baru
                                    </Label>
                                    <Input
                                        id="confirm-password"
                                        type="password"
                                        value={
                                            passwordForm.data
                                                .password_confirmation
                                        }
                                        onChange={(e) =>
                                            passwordForm.setData(
                                                'password_confirmation',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                </div>

                                <div className="flex justify-end">
                                    <Button
                                        type="submit"
                                        variant="outline"
                                        disabled={passwordForm.processing}
                                    >
                                        {passwordForm.processing && (
                                            <Spinner data-icon="inline-start" />
                                        )}
                                        Perbarui Password
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                Tampilan Tema
                            </CardTitle>
                            <CardDescription>
                                Pilih tema terang, gelap, atau mengikuti sistem.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <AppearanceToggleTab />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}
