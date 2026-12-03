import { Head, Link } from '@inertiajs/react';
import { CheckCircle2, CreditCard, FileText, Receipt } from 'lucide-react';
import PaymentReceiptController from '@/actions/App/Http/Controllers/PaymentReceiptController';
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
import type { TenantInvoiceItem } from './types';

interface Props {
    invoices: TenantInvoiceItem[];
}

function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

function formatDate(dateString: string | null): string {
    if (!dateString) {
        return '-';
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(dateString));
}

const INVOICE_STATUS_MAP: Record<
    TenantInvoiceItem['status'],
    { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
    paid: { label: 'Lunas', variant: 'default' },
    unpaid: { label: 'Belum Bayar', variant: 'secondary' },
    pending_payment: { label: 'Menunggu Bayar', variant: 'outline' },
    overdue: { label: 'Jatuh Tempo', variant: 'destructive' },
};

export default function TenantInvoicesPage({ invoices }: Props) {
    const unpaidInvoices = invoices.filter((inv) => inv.status !== 'paid');
    const paidInvoices = invoices.filter((inv) => inv.status === 'paid');

    return (
        <>
            <Head title="Tagihan Saya" />

            <div className="flex flex-col gap-1">
                <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                    <Receipt className="size-6 text-primary" />
                    Tagihan Sewa Anda
                </h1>
                <p className="text-sm text-muted-foreground">
                    Daftar tagihan aktif dan riwayat pembayaran sewa kamar Anda.
                </p>
            </div>

            {invoices.length === 0 ? (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                        <CheckCircle2 className="size-8 text-emerald-500" />
                        <p className="font-medium">Belum ada tagihan</p>
                        <p className="text-sm text-muted-foreground">
                            Tagihan bulanan Anda akan muncul di halaman ini.
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-6 lg:grid-cols-12">
                    <Card className="min-w-0 lg:col-span-7">
                        <CardHeader>
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <CardTitle className="text-base">
                                        Perlu Dibayar
                                    </CardTitle>
                                    <CardDescription>
                                        Selesaikan sebelum tanggal jatuh tempo.
                                    </CardDescription>
                                </div>
                                {unpaidInvoices.length > 0 && (
                                    <Badge variant="destructive">
                                        {unpaidInvoices.length} Aktif
                                    </Badge>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-3">
                            {unpaidInvoices.length === 0 ? (
                                <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed py-8 text-center">
                                    <CheckCircle2 className="size-6 text-emerald-500" />
                                    <p className="text-sm font-medium">
                                        Semua tagihan sudah lunas
                                    </p>
                                </div>
                            ) : (
                                unpaidInvoices.map((inv) => {
                                    const badge = INVOICE_STATUS_MAP[inv.status];
                                    return (
                                        <div
                                            key={inv.id}
                                            className="flex flex-col justify-between gap-4 rounded-xl border bg-muted/20 p-4 sm:flex-row sm:items-center"
                                        >
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono text-sm font-semibold">
                                                        {inv.invoice_number}
                                                    </span>
                                                    <Badge variant={badge.variant}>
                                                        {badge.label}
                                                    </Badge>
                                                </div>
                                                <p className="text-xs text-muted-foreground">
                                                    Periode {inv.period_month} ·
                                                    Jatuh tempo{' '}
                                                    {formatDate(inv.due_date)}
                                                </p>
                                            </div>
                                            <div className="flex items-center justify-between gap-4 sm:justify-end">
                                                <span className="text-lg font-bold tabular-nums">
                                                    {formatRupiah(inv.total_amount)}
                                                </span>
                                                <Button size="sm" asChild>
                                                    <Link
                                                        href={TenantPortalController.showPay.url(
                                                            inv.id,
                                                        )}
                                                    >
                                                        <CreditCard data-icon="inline-start" />
                                                        Bayar Sekarang
                                                    </Link>
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </CardContent>
                    </Card>

                    <Card className="min-w-0 lg:col-span-5">
                        <CardHeader>
                            <CardTitle className="text-base">
                                Riwayat Lunas
                            </CardTitle>
                            <CardDescription>
                                Pembayaran yang sudah terverifikasi.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {paidInvoices.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    Belum ada riwayat pembayaran lunas.
                                </p>
                            ) : (
                                <div className="flex flex-col divide-y rounded-lg border">
                                    {paidInvoices.map((inv) => (
                                        <div
                                            key={inv.id}
                                            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                                        >
                                            <div className="min-w-0">
                                                <p className="font-medium">
                                                    {inv.invoice_number} ·{' '}
                                                    {inv.period_month}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    Dibayar{' '}
                                                    {formatDate(inv.paid_at)}
                                                </p>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-semibold tabular-nums">
                                                    {formatRupiah(
                                                        inv.total_amount,
                                                    )}
                                                </span>
                                                <Badge variant="default">
                                                    Lunas
                                                </Badge>
                                                {inv.settled_payment_id && (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="h-7 text-xs"
                                                        asChild
                                                    >
                                                        <Link
                                                            href={PaymentReceiptController.showTenant.url(
                                                                inv.settled_payment_id,
                                                            )}
                                                        >
                                                            <FileText data-icon="inline-start" />
                                                            Struk
                                                        </Link>
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            )}
        </>
    );
}
