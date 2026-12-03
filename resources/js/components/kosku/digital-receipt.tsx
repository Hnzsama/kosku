import { Link } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Building2,
    CheckCircle2,
    Printer,
    ShieldCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

export interface DigitalReceiptData {
    id: number;
    order_id: string;
    verification_code: string;
    status: string;
    is_valid: boolean;
    method: string;
    payment_channel: string | null;
    midtrans_payment_type: string | null;
    midtrans_transaction_id: string | null;
    va_number: string | null;
    amount: number;
    admin_fee: number;
    principal_amount: number;
    paid_at: string | null;
    recorded_by: string | null;
    notes: string | null;
    invoice: {
        id: number;
        invoice_number: string;
        type: string;
        period_month: string;
        due_date: string;
        notes: string | null;
    };
    tenant: {
        name: string;
        email: string;
        phone: string | null;
    };
    room: {
        code: string;
        floor: number;
        type: string;
    };
    kos: {
        name: string;
        address: string;
        phone: string;
    };
}

interface DigitalReceiptProps {
    receipt: DigitalReceiptData;
    backHref: string;
    backLabel?: string;
    pdfHref?: string;
}

const CODE39_PATTERNS: Record<string, string> = {
    '0': '000110100',
    '1': '100100001',
    '2': '001100001',
    '3': '101100000',
    '4': '000110001',
    '5': '100110000',
    '6': '001110000',
    '7': '000100101',
    '8': '100100100',
    '9': '001100100',
    A: '100001001',
    B: '001001001',
    C: '101001000',
    D: '000011001',
    E: '100011000',
    F: '001011000',
    G: '000001101',
    H: '100001100',
    I: '001001100',
    J: '000011100',
    K: '100000011',
    L: '001000011',
    M: '101000010',
    N: '000010011',
    O: '100010010',
    P: '001010010',
    Q: '000000111',
    R: '100000110',
    S: '001000110',
    T: '000010110',
    U: '110000001',
    V: '011000001',
    W: '111000000',
    X: '010010001',
    Y: '110010000',
    Z: '011010000',
    '-': '010000101',
    '.': '110000100',
    ' ': '011000100',
    '*': '010010100',
};

function BarcodeSvg({ value }: { value: string }) {
    const sanitized = value.toUpperCase().replace(/[^A-Z0-9\-. ]/g, '-');
    const full = `*${sanitized}*`;
    const bars: Array<{ x: number; width: number }> = [];
    let cursor = 0;

    for (let c = 0; c < full.length; c++) {
        const pattern = CODE39_PATTERNS[full[c]] ?? CODE39_PATTERNS['-'];
        for (let i = 0; i < 9; i++) {
            const units = pattern[i] === '1' ? 3 : 1;
            if (i % 2 === 0) {
                bars.push({ x: cursor, width: units });
            }
            cursor += units;
        }
        if (c < full.length - 1) {
            cursor += 1;
        }
    }

    return (
        <div className="flex flex-col items-center gap-1.5 rounded-lg border bg-white px-4 py-3 text-black">
            <svg
                viewBox={`0 0 ${cursor} 44`}
                className="h-11 w-full max-w-[260px]"
                preserveAspectRatio="none"
                role="img"
                aria-label={`Barcode verifikasi ${sanitized}`}
            >
                {bars.map((bar, idx) => (
                    <rect
                        key={idx}
                        x={bar.x}
                        y={0}
                        width={bar.width}
                        height={44}
                        fill="currentColor"
                    />
                ))}
            </svg>
            <span className="font-mono text-[11px] font-semibold tracking-[0.22em]">
                {sanitized}
            </span>
        </div>
    );
}

const INVOICE_TYPE_LABELS: Record<string, string> = {
    booking_dp: 'DP Booking Kamar',
    monthly_rent: 'Sewa Bulanan',
    prorate_rent: 'Sewa Prorate',
    deposit: 'Deposit Kamar',
    penalty: 'Denda / Biaya Tambahan',
    other: 'Tagihan Lainnya',
};

const CHANNEL_LABELS: Record<string, string> = {
    qris: 'Midtrans QRIS',
    bca_va: 'Midtrans BCA Virtual Account',
    bri_va: 'Midtrans BRI Virtual Account',
    cash: 'Tunai (Kasir Kos)',
    bank_transfer: 'Transfer Bank Manual',
    midtrans: 'Midtrans Payment Gateway',
};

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
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(dateString));
}

export function DigitalReceipt({
    receipt,
    backHref,
    backLabel = 'Kembali',
    pdfHref,
}: DigitalReceiptProps) {
    const channelLabel =
        (receipt.payment_channel && CHANNEL_LABELS[receipt.payment_channel]) ||
        CHANNEL_LABELS[receipt.method] ||
        receipt.method.toUpperCase();

    return (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
            {/* Action Bar */}
            <div className="flex items-center justify-between gap-3">
                <Button variant="outline" size="sm" asChild>
                    <Link href={backHref}>
                        <ArrowLeft data-icon="inline-start" />
                        {backLabel}
                    </Link>
                </Button>
                {pdfHref ? (
                    <Button size="sm" asChild>
                        <a
                            href={pdfHref}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <Printer data-icon="inline-start" />
                            Cetak / Unduh PDF Struk
                        </a>
                    </Button>
                ) : (
                    <Button size="sm" onClick={() => window.print()}>
                        <Printer data-icon="inline-start" />
                        Cetak / Unduh PDF Struk
                    </Button>
                )}
            </div>

            {/* Receipt Card */}
            <Card className="overflow-hidden border-2 shadow-sm print:border print:shadow-none">
                <div className="flex flex-col gap-3 border-b bg-muted/30 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                            <Building2 className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold tracking-tight">
                                {receipt.kos.name}
                            </h1>
                            {receipt.kos.address && (
                                <p className="text-xs text-muted-foreground">
                                    {receipt.kos.address}
                                </p>
                            )}
                            {receipt.kos.phone && (
                                <p className="text-xs text-muted-foreground">
                                    Telp/WA: {receipt.kos.phone}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col items-start gap-1 sm:items-end">
                        {receipt.is_valid ? (
                            <Badge className="gap-1 bg-emerald-600 text-white hover:bg-emerald-600">
                                <CheckCircle2 className="size-3.5" />
                                PEMBAYARAN SAH / LUNAS
                            </Badge>
                        ) : (
                            <Badge variant="destructive" className="gap-1">
                                <AlertTriangle className="size-3.5" />
                                BELUM LUNAS ({receipt.status.toUpperCase()})
                            </Badge>
                        )}
                        <span className="font-mono text-xs text-muted-foreground">
                            {receipt.order_id}
                        </span>
                    </div>
                </div>

                <CardContent className="flex flex-col gap-5 p-6">
                    {/* Verification Banner */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-4 py-3 text-xs">
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="size-4 text-primary" />
                            <span className="text-muted-foreground">
                                Kode Verifikasi Digital:
                            </span>
                            <span className="font-mono font-bold tracking-wider text-foreground">
                                {receipt.verification_code}
                            </span>
                        </div>
                        <span className="text-muted-foreground">
                            Waktu Bayar: {formatDateTime(receipt.paid_at)}
                        </span>
                    </div>

                    {/* Payer & Purpose Info */}
                    <div className="grid gap-4 text-sm sm:grid-cols-2">
                        <div className="flex flex-col gap-1">
                            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Dibayarkan Oleh
                            </span>
                            <p className="font-semibold">
                                {receipt.tenant.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {receipt.tenant.phone || receipt.tenant.email}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Kamar {receipt.room.code} ({receipt.room.type} ·
                                Lt. {receipt.room.floor})
                            </p>
                        </div>

                        <div className="flex flex-col gap-1 sm:text-right">
                            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Keperluan Pembayaran
                            </span>
                            <p className="font-semibold">
                                {INVOICE_TYPE_LABELS[receipt.invoice.type] ??
                                    receipt.invoice.type}
                            </p>
                            <p className="font-mono text-xs text-muted-foreground">
                                {receipt.invoice.invoice_number} · Periode{' '}
                                {receipt.invoice.period_month}
                            </p>
                            {receipt.invoice.notes && (
                                <p className="text-xs text-muted-foreground">
                                    {receipt.invoice.notes}
                                </p>
                            )}
                        </div>
                    </div>

                    <Separator />

                    {/* Payment Breakdown */}
                    <div className="flex flex-col gap-2.5 text-sm">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                                Metode Pembayaran
                            </span>
                            <span className="font-medium">{channelLabel}</span>
                        </div>

                        {receipt.va_number && (
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    Nomor Virtual Account
                                </span>
                                <span className="font-mono text-xs font-medium">
                                    {receipt.va_number}
                                </span>
                            </div>
                        )}

                        {receipt.midtrans_transaction_id && (
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    ID Transaksi Midtrans
                                </span>
                                <span className="font-mono text-xs">
                                    {receipt.midtrans_transaction_id}
                                </span>
                            </div>
                        )}

                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                                Diverifikasi / Dicatat Oleh
                            </span>
                            <span className="font-medium">
                                {receipt.recorded_by ??
                                    'Otomatis via Payment Gateway'}
                            </span>
                        </div>

                        <Separator />

                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                                Pokok Tagihan
                            </span>
                            <span className="tabular-nums">
                                {formatRupiah(receipt.principal_amount)}
                            </span>
                        </div>

                        {receipt.admin_fee > 0 && (
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    Biaya Admin Payment Gateway
                                </span>
                                <span className="tabular-nums">
                                    {formatRupiah(receipt.admin_fee)}
                                </span>
                            </div>
                        )}

                        <div className="flex items-center justify-between rounded-lg bg-muted/40 px-4 py-3 text-base font-bold">
                            <span>Total Dibayar</span>
                            <span className="tabular-nums text-primary">
                                {formatRupiah(receipt.amount)}
                            </span>
                        </div>
                    </div>

                    {receipt.notes && (
                        <p className="rounded-md bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                            Catatan: {receipt.notes}
                        </p>
                    )}

                    <BarcodeSvg value={receipt.verification_code} />

                    <p className="text-center text-[11px] text-muted-foreground">
                        Struk digital ini diterbitkan secara sah oleh sistem{' '}
                        {receipt.kos.name} dan berlaku sebagai bukti pembayaran resmi.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
