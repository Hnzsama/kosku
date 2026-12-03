import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Check,
    CheckCircle2,
    Clock,
    Copy,
    Landmark,
    QrCode,
    RefreshCw,
} from 'lucide-react';
import { useState } from 'react';
import TenantPortalController from '@/actions/App/Http/Controllers/Tenant/TenantPortalController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { index as tenantInvoices } from '@/routes/tenant/invoices';

interface InvoicePayInfo {
    id: number;
    invoice_number: string;
    period_month: string;
    due_date: string;
    total_amount: number;
    paid_amount: number;
    remaining_amount: number;
    status: string;
    room_code: string;
}

interface ChannelOption {
    key: 'qris' | 'bca_va' | 'bri_va';
    label: string;
    fee_label: string;
    admin_fee: number;
}

interface ActivePaymentInfo {
    id: number;
    order_id: string;
    channel: 'qris' | 'bca_va' | 'bri_va';
    amount: number;
    admin_fee: number;
    va_number: string | null;
    qris_url: string | null;
    expires_at: string | null;
}

interface Props {
    invoice: InvoicePayInfo;
    channels: ChannelOption[];
    activePayment: ActivePaymentInfo | null;
}

function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

function formatDateTime(dateString: string | null): string {
    if (!dateString) {
        return '-';
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(dateString));
}

export default function TenantPayPage({
    invoice,
    channels,
    activePayment,
}: Props) {
    const [selectedChannel, setSelectedChannel] = useState<
        'qris' | 'bca_va' | 'bri_va'
    >(activePayment?.channel ?? 'qris');
    const [submitting, setSubmitting] = useState(false);
    const [checking, setChecking] = useState(false);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const activeOption =
        channels.find((c) => c.key === selectedChannel) ?? channels[0];
    const totalWithFee = invoice.remaining_amount + (activeOption?.admin_fee ?? 0);

    const handleCreateCharge = () => {
        setSubmitting(true);
        router.post(
            TenantPortalController.payInvoice.url(invoice.id),
            { channel: selectedChannel },
            {
                preserveScroll: true,
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const handleCheckStatus = () => {
        setChecking(true);
        router.post(
            TenantPortalController.checkPaymentStatus.url(invoice.id),
            {},
            {
                preserveScroll: true,
                onFinish: () => setChecking(false),
            },
        );
    };

    const copyText = async (key: string, value: string) => {
        await navigator.clipboard.writeText(value);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2000);
    };

    const isPaid = invoice.status === 'paid' || invoice.remaining_amount <= 0;

    return (
        <>
            <Head title={`Bayar ${invoice.invoice_number}`} />

            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <Button variant="outline" size="icon" asChild>
                        <Link href={tenantInvoices()}>
                            <ArrowLeft className="size-4" />
                        </Link>
                    </Button>
                    <div className="min-w-0">
                        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                            Pembayaran Tagihan
                        </h1>
                        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-xs text-muted-foreground">
                            <span className="whitespace-nowrap">
                                {invoice.invoice_number}
                            </span>
                            <span>·</span>
                            <span className="whitespace-nowrap">
                                Kamar {invoice.room_code}
                            </span>
                            <span>·</span>
                            <span className="whitespace-nowrap">
                                Periode {invoice.period_month}
                            </span>
                        </p>
                    </div>
                </div>
            </div>

            {isPaid ? (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                        <div className="flex size-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="size-6" />
                        </div>
                        <h2 className="text-lg font-semibold">
                            Tagihan Sudah Lunas
                        </h2>
                        <p className="max-w-md text-sm text-muted-foreground">
                            Pembayaran untuk {invoice.invoice_number} telah diterima dan terverifikasi.
                        </p>
                        <Button asChild className="mt-2">
                            <Link href={tenantInvoices()}>
                                Kembali ke Daftar Tagihan
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-6 lg:grid-cols-12">
                    {/* Left: Method Selector + Fee Breakdown */}
                    <Card className="min-w-0 lg:col-span-5">
                        <CardHeader>
                            <CardTitle className="text-base">
                                Pilih Metode Pembayaran
                            </CardTitle>
                            <CardDescription>
                                Biaya admin ditambahkan sesuai metode yang dipilih.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-4">
                            <div className="flex flex-col gap-2.5">
                                {channels.map((ch) => {
                                    const selected = selectedChannel === ch.key;
                                    const isQris = ch.key === 'qris';
                                    return (
                                        <button
                                            key={ch.key}
                                            type="button"
                                            onClick={() =>
                                                setSelectedChannel(ch.key)
                                            }
                                            className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                                                selected
                                                    ? 'border-primary bg-primary/5 ring-1 ring-primary'
                                                    : 'hover:bg-muted/40'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                                                        selected
                                                            ? 'bg-primary text-primary-foreground'
                                                            : 'bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    {isQris ? (
                                                        <QrCode className="size-4" />
                                                    ) : (
                                                        <Landmark className="size-4" />
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold">
                                                        {ch.label}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {ch.fee_label}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                                                +{formatRupiah(ch.admin_fee)}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            <Separator />

                            <div className="flex flex-col gap-2 rounded-lg bg-muted/30 p-3.5 text-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">
                                        Tagihan Pokok
                                    </span>
                                    <span className="tabular-nums">
                                        {formatRupiah(invoice.remaining_amount)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-muted-foreground">
                                        Biaya Admin{' '}
                                        {selectedChannel === 'qris'
                                            ? '(0,7%)'
                                            : '(VA)'}
                                    </span>
                                    <span className="shrink-0 tabular-nums">
                                        {formatRupiah(
                                            activeOption?.admin_fee ?? 0,
                                        )}
                                    </span>
                                </div>
                                <Separator />
                                <div className="flex items-center justify-between font-bold">
                                    <span>Total Pembayaran</span>
                                    <span className="text-base tabular-nums text-primary">
                                        {formatRupiah(totalWithFee)}
                                    </span>
                                </div>
                            </div>

                            <Button
                                type="button"
                                className="w-full"
                                onClick={handleCreateCharge}
                                disabled={submitting}
                            >
                                {submitting && <Spinner data-icon="inline-start" />}
                                {activePayment &&
                                activePayment.channel === selectedChannel
                                    ? 'Perbarui Kode Pembayaran'
                                    : 'Tampilkan Kode Pembayaran'}
                            </Button>
                        </CardContent>
                    </Card>

                    {/* Right: Payment Instructions (QRIS or Virtual Account) */}
                    <Card className="min-w-0 lg:col-span-7">
                        <CardHeader>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <CardTitle className="text-base">
                                        Instruksi Pembayaran
                                    </CardTitle>
                                    <CardDescription>
                                        {activePayment
                                            ? `Order ID: ${activePayment.order_id}`
                                            : 'Pilih metode dan klik tombol untuk memunculkan QRIS atau Nomor VA.'}
                                    </CardDescription>
                                </div>
                                {activePayment?.expires_at && (
                                    <Badge
                                        variant="outline"
                                        className="gap-1 text-xs"
                                    >
                                        <Clock className="size-3" />
                                        Berlaku s/d{' '}
                                        {formatDateTime(
                                            activePayment.expires_at,
                                        )}
                                    </Badge>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent>
                            {!activePayment ? (
                                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed py-14 text-center">
                                    <QrCode className="size-10 text-muted-foreground/60" />
                                    <p className="text-sm font-medium">
                                        Kode pembayaran belum dibuat
                                    </p>
                                    <p className="max-w-sm text-xs text-muted-foreground">
                                        Pilih QRIS, BCA Virtual Account, atau BRI Virtual Account di sebelah kiri, lalu klik &ldquo;Tampilkan Kode Pembayaran&rdquo;.
                                    </p>
                                </div>
                            ) : activePayment.channel === 'qris' ? (
                                <div className="flex flex-col items-center gap-5">
                                    <Badge variant="secondary">QRIS</Badge>
                                    {activePayment.qris_url ? (
                                        <div className="rounded-2xl border bg-white p-4 shadow-xs">
                                            <img
                                                src={activePayment.qris_url}
                                                alt="Kode QRIS Pembayaran"
                                                className="size-56 object-contain sm:size-64"
                                            />
                                        </div>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">
                                            Gambar QRIS tidak tersedia.
                                        </p>
                                    )}

                                    <div className="flex w-full max-w-md flex-col gap-2 rounded-xl border bg-muted/20 p-4 text-center">
                                        <span className="text-xs text-muted-foreground">
                                            Total yang harus dibayar
                                        </span>
                                        <span className="text-2xl font-bold tabular-nums">
                                            {formatRupiah(activePayment.amount)}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            Scan menggunakan GoPay, OVO, DANA, ShopeePay, BCA Mobile, Livin&apos;, BRImo, atau aplikasi QRIS lainnya.
                                        </span>
                                    </div>

                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleCheckStatus}
                                        disabled={checking}
                                    >
                                        {checking ? (
                                            <Spinner data-icon="inline-start" />
                                        ) : (
                                            <RefreshCw data-icon="inline-start" />
                                        )}
                                        Cek Status Pembayaran
                                    </Button>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-5">
                                    <div className="flex items-center gap-2">
                                        <Badge variant="secondary">
                                            {activePayment.channel === 'bca_va'
                                                ? 'BCA Virtual Account'
                                                : 'BRI Virtual Account'}
                                        </Badge>
                                    </div>

                                    <div className="flex flex-col gap-3 rounded-xl border bg-muted/20 p-4">
                                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                                            <div className="min-w-0">
                                                <span className="text-xs text-muted-foreground">
                                                    Nomor Virtual Account
                                                </span>
                                                <p className="break-all font-mono text-lg font-bold sm:text-xl sm:tracking-wide">
                                                    {activePayment.va_number ??
                                                        '-'}
                                                </p>
                                            </div>
                                            {activePayment.va_number && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="shrink-0 self-start sm:self-auto"
                                                    onClick={() =>
                                                        copyText(
                                                            'va',
                                                            activePayment.va_number ??
                                                                '',
                                                        )
                                                    }
                                                >
                                                    {copiedKey === 'va' ? (
                                                        <Check data-icon="inline-start" />
                                                    ) : (
                                                        <Copy data-icon="inline-start" />
                                                    )}
                                                    {copiedKey === 'va'
                                                        ? 'Tersalin'
                                                        : 'Salin VA'}
                                                </Button>
                                            )}
                                        </div>

                                        <Separator />

                                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                                            <div className="min-w-0">
                                                <span className="text-xs text-muted-foreground">
                                                    Total Transfer (Termasuk Biaya Admin)
                                                </span>
                                                <p className="text-lg font-bold tabular-nums text-primary">
                                                    {formatRupiah(
                                                        activePayment.amount,
                                                    )}
                                                </p>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="shrink-0 self-start sm:self-auto"
                                                onClick={() =>
                                                    copyText(
                                                        'amount',
                                                        String(
                                                            activePayment.amount,
                                                        ),
                                                    )
                                                }
                                            >
                                                {copiedKey === 'amount' ? (
                                                    <Check data-icon="inline-start" />
                                                ) : (
                                                    <Copy data-icon="inline-start" />
                                                )}
                                                {copiedKey === 'amount'
                                                    ? 'Tersalin'
                                                    : 'Salin Nominal'}
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1.5 rounded-lg border p-4 text-xs text-muted-foreground">
                                        <p className="font-semibold text-foreground">
                                            Cara Pembayaran:
                                        </p>
                                        <p>
                                            1. Buka aplikasi m-Banking atau ATM{' '}
                                            {activePayment.channel === 'bca_va'
                                                ? 'BCA'
                                                : 'BRI'}
                                            .
                                        </p>
                                        <p>
                                            2. Pilih menu Transfer &rarr;{' '}
                                            {activePayment.channel === 'bca_va'
                                                ? 'BCA Virtual Account'
                                                : 'BRIVA'}
                                            .
                                        </p>
                                        <p>
                                            3. Masukkan nomor VA di atas dan pastikan nominal sesuai ({formatRupiah(activePayment.amount)}).
                                        </p>
                                        <p>
                                            4. Setelah transfer berhasil, status tagihan akan otomatis lunas atau klik tombol Cek Status di bawah.
                                        </p>
                                    </div>

                                    <div className="flex justify-end">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={handleCheckStatus}
                                            disabled={checking}
                                        >
                                            {checking ? (
                                                <Spinner data-icon="inline-start" />
                                            ) : (
                                                <RefreshCw data-icon="inline-start" />
                                            )}
                                            Cek Status Pembayaran
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            )}
        </>
    );
}
