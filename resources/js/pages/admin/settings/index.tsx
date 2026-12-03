import { Head, useForm } from '@inertiajs/react';
import { Building2, Loader2, MessageSquareText, Receipt, Save } from 'lucide-react';
import SettingController from '@/actions/App/Http/Controllers/Admin/SettingController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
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
import { Textarea } from '@/components/ui/textarea';
import { index as settingsIndex } from '@/routes/admin/settings';
import { type KosSettingsData, TEMPLATE_PLACEHOLDERS } from './types';

interface Props {
    settings: KosSettingsData;
}

export default function KosSettingsIndex({ settings }: Props) {
    const { data, setData, put, processing, errors, isDirty } =
        useForm<KosSettingsData>({
            ...settings,
        });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        put(SettingController.update.url(), {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Pengaturan Kos" />
            <form
                onSubmit={handleSubmit}
                className="flex flex-1 flex-col gap-6 p-4 md:p-6"
            >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Pengaturan Kos & Integrasi
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Atur profil kos, kebijakan denda keterlambatan, dan template pesan pengingat tagihan.
                        </p>
                    </div>
                    <Button type="submit" disabled={processing}>
                        {processing ? (
                            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                        ) : (
                            <Save className="mr-1.5 h-4 w-4" />
                        )}
                        Simpan Pengaturan
                    </Button>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Building2 className="h-4 w-4 text-primary" />
                                Profil Kos
                            </CardTitle>
                            <CardDescription>
                                Informasi identitas kos yang tampil pada tagihan dan notifikasi penghuni.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="kos_name">Nama Kos</Label>
                                <Input
                                    id="kos_name"
                                    value={data.kos_name}
                                    onChange={(e) => setData('kos_name', e.target.value)}
                                    required
                                />
                                {errors.kos_name && (
                                    <p className="text-xs text-destructive">
                                        {errors.kos_name}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="kos_phone">Nomor Telepon Kos</Label>
                                <Input
                                    id="kos_phone"
                                    value={data.kos_phone}
                                    onChange={(e) => setData('kos_phone', e.target.value)}
                                    required
                                />
                                {errors.kos_phone && (
                                    <p className="text-xs text-destructive">
                                        {errors.kos_phone}
                                    </p>
                                )}
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="kos_cp_name">
                                        Nama Contact Person (CP)
                                    </Label>
                                    <Input
                                        id="kos_cp_name"
                                        value={data.kos_cp_name}
                                        onChange={(e) =>
                                            setData('kos_cp_name', e.target.value)
                                        }
                                        placeholder="Contoh: Ibu Sari / Penjaga Kos"
                                        required
                                    />
                                    {errors.kos_cp_name && (
                                        <p className="text-xs text-destructive">
                                            {errors.kos_cp_name}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="kos_cp_phone">
                                        Nomor WhatsApp CP
                                    </Label>
                                    <Input
                                        id="kos_cp_phone"
                                        value={data.kos_cp_phone}
                                        onChange={(e) =>
                                            setData('kos_cp_phone', e.target.value)
                                        }
                                        placeholder="0812xxxxxxxx"
                                        required
                                    />
                                    {errors.kos_cp_phone && (
                                        <p className="text-xs text-destructive">
                                            {errors.kos_cp_phone}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="kos_address">Alamat Lengkap</Label>
                                <Textarea
                                    id="kos_address"
                                    rows={3}
                                    value={data.kos_address}
                                    onChange={(e) => setData('kos_address', e.target.value)}
                                    required
                                />
                                {errors.kos_address && (
                                    <p className="text-xs text-destructive">
                                        {errors.kos_address}
                                    </p>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Receipt className="h-4 w-4 text-primary" />
                                Kebijakan Denda Keterlambatan
                            </CardTitle>
                            <CardDescription>
                                Aturan otomatis denda saat tagihan melewati tanggal jatuh tempo dan masa tenggang.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center gap-2.5 rounded-lg border p-3">
                                <Checkbox
                                    id="late_fee_enabled"
                                    checked={data.late_fee_enabled}
                                    onCheckedChange={(checked) =>
                                        setData('late_fee_enabled', checked === true)
                                    }
                                />
                                <div className="space-y-0.5">
                                    <Label
                                        htmlFor="late_fee_enabled"
                                        className="cursor-pointer font-medium"
                                    >
                                        Aktifkan Denda Keterlambatan Otomatis
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        Denda dihitung saat pelunasan jika melewati masa tenggang.
                                    </p>
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="late_fee_type">Skema Denda</Label>
                                    <Select
                                        value={data.late_fee_type}
                                        onValueChange={(value) =>
                                            setData(
                                                'late_fee_type',
                                                value as KosSettingsData['late_fee_type'],
                                            )
                                        }
                                    >
                                        <SelectTrigger id="late_fee_type">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="fixed_per_day">
                                                Nominal Tetap / Hari
                                            </SelectItem>
                                            <SelectItem value="fixed_once">
                                                Nominal Tetap Sekali
                                            </SelectItem>
                                            <SelectItem value="percent">
                                                Persentase (%)
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="late_fee_grace_days">
                                        Masa Tenggang (Hari)
                                    </Label>
                                    <Input
                                        id="late_fee_grace_days"
                                        type="number"
                                        min={0}
                                        max={31}
                                        value={data.late_fee_grace_days}
                                        onChange={(e) =>
                                            setData(
                                                'late_fee_grace_days',
                                                Number(e.target.value) || 0,
                                            )
                                        }
                                    />
                                    {errors.late_fee_grace_days && (
                                        <p className="text-xs text-destructive">
                                            {errors.late_fee_grace_days}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="late_fee_amount">
                                    {data.late_fee_type === 'percent'
                                        ? 'Persentase Denda (%)'
                                        : 'Nominal Denda (Rp)'}
                                </Label>
                                <Input
                                    id="late_fee_amount"
                                    type="number"
                                    min={0}
                                    value={data.late_fee_amount}
                                    onChange={(e) =>
                                        setData(
                                            'late_fee_amount',
                                            Number(e.target.value) || 0,
                                        )
                                    }
                                />
                                {errors.late_fee_amount && (
                                    <p className="text-xs text-destructive">
                                        {errors.late_fee_amount}
                                    </p>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <MessageSquareText className="h-4 w-4 text-primary" />
                            Template Pesan Pengingat Tagihan
                        </CardTitle>
                        <CardDescription>
                            Gunakan variabel placeholder di bawah ini untuk mengisi detail penghuni & tagihan secara otomatis.
                        </CardDescription>
                        <div className="flex flex-wrap gap-1.5 pt-2">
                            {TEMPLATE_PLACEHOLDERS.map((placeholder) => (
                                <Badge
                                    key={placeholder}
                                    variant="secondary"
                                    className="font-mono text-[11px]"
                                >
                                    {placeholder}
                                </Badge>
                            ))}
                        </div>
                    </CardHeader>
                    <CardContent className="grid gap-5 lg:grid-cols-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="template_reminder_h_minus_3">
                                Pengingat H-3 Jatuh Tempo
                            </Label>
                            <Textarea
                                id="template_reminder_h_minus_3"
                                rows={6}
                                value={data.template_reminder_h_minus_3}
                                onChange={(e) =>
                                    setData('template_reminder_h_minus_3', e.target.value)
                                }
                                required
                            />
                            {errors.template_reminder_h_minus_3 && (
                                <p className="text-xs text-destructive">
                                    {errors.template_reminder_h_minus_3}
                                </p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="template_reminder_due_date">
                                Pengingat Hari H Jatuh Tempo
                            </Label>
                            <Textarea
                                id="template_reminder_due_date"
                                rows={6}
                                value={data.template_reminder_due_date}
                                onChange={(e) =>
                                    setData('template_reminder_due_date', e.target.value)
                                }
                                required
                            />
                            {errors.template_reminder_due_date && (
                                <p className="text-xs text-destructive">
                                    {errors.template_reminder_due_date}
                                </p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="template_reminder_h_plus_3">
                                Pengingat H+3 Lewat Jatuh Tempo
                            </Label>
                            <Textarea
                                id="template_reminder_h_plus_3"
                                rows={6}
                                value={data.template_reminder_h_plus_3}
                                onChange={(e) =>
                                    setData('template_reminder_h_plus_3', e.target.value)
                                }
                                required
                            />
                            {errors.template_reminder_h_plus_3 && (
                                <p className="text-xs text-destructive">
                                    {errors.template_reminder_h_plus_3}
                                </p>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {isDirty && (
                    <div className="flex items-center justify-end gap-3 rounded-lg border bg-card p-3 shadow-xs">
                        <span className="text-xs text-muted-foreground">
                            Ada perubahan pengaturan yang belum disimpan.
                        </span>
                        <Button type="submit" size="sm" disabled={processing}>
                            {processing ? (
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            ) : (
                                <Save className="mr-1.5 h-3.5 w-3.5" />
                            )}
                            Simpan Perubahan
                        </Button>
                    </div>
                )}
            </form>
        </>
    );
}

KosSettingsIndex.layout = {
    breadcrumbs: [{ title: 'Pengaturan Kos', href: settingsIndex() }],
};
