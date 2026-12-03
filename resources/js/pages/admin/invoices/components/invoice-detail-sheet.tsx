import { Link } from '@inertiajs/react';
import { Receipt } from 'lucide-react';
import PaymentReceiptController from '@/actions/App/Http/Controllers/PaymentReceiptController';
import { StatusBadge } from '@/components/kosku/status-badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { formatDate, formatDateTime, formatRupiah } from '@/lib/format';
import type { InvoiceItem } from '../types';
import { INVOICE_TYPE_LABELS } from '../types';

export function InvoiceDetailSheet({
    invoice,
    onClose,
}: {
    invoice: InvoiceItem | null;
    onClose: () => void;
}) {
    return (
        <Sheet
            open={invoice !== null}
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
                                <Receipt className="size-4" />
                            </div>
                            <div>
                                <SheetTitle className="font-mono">
                                    {invoice?.invoice_number}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    {invoice?.tenant.user.name} • Kamar{' '}
                                    {invoice?.lease.room.code}
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    {invoice && (
                        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm">
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    Status Tagihan
                                </span>
                                <StatusBadge
                                    domain="invoice"
                                    status={invoice.status}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4 rounded-xl border bg-muted/20 p-4">
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Jenis Tagihan
                                    </div>
                                    <div className="mt-0.5 font-medium">
                                        {INVOICE_TYPE_LABELS[invoice.type]}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Jatuh Tempo
                                    </div>
                                    <div className="mt-0.5 font-medium">
                                        {formatDate(invoice.due_date)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Pokok + Denda
                                    </div>
                                    <div className="mt-0.5 font-semibold tabular-nums">
                                        {formatRupiah(invoice.amount)} +{' '}
                                        {formatRupiah(invoice.late_fee_amount)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Total / Terbayar
                                    </div>
                                    <div className="mt-0.5 font-semibold tabular-nums">
                                        {formatRupiah(invoice.total_amount)} /{' '}
                                        {formatRupiah(invoice.paid_amount)}
                                    </div>
                                </div>
                            </div>

                            {invoice.notes && (
                                <p className="text-xs text-muted-foreground">
                                    Keterangan: {invoice.notes}
                                </p>
                            )}

                            <Separator />

                            <div className="space-y-3">
                                <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Riwayat Transaksi Pembayaran
                                </div>
                                {invoice.payments.length === 0 ? (
                                    <p className="text-xs text-muted-foreground">
                                        Belum ada catatan pembayaran.
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {invoice.payments.map((payment) => (
                                            <div
                                                key={payment.id}
                                                className="space-y-1 rounded-lg border p-3"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className="font-mono text-xs font-medium">
                                                        {payment.order_id}
                                                    </span>
                                                    <StatusBadge
                                                        domain="payment"
                                                        status={payment.status}
                                                    />
                                                </div>
                                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                                    <span>
                                                        Metode:{' '}
                                                        {payment.method.toUpperCase()}
                                                        {payment.midtrans_payment_type
                                                            ? ` (${payment.midtrans_payment_type})`
                                                            : ''}
                                                    </span>
                                                    <span className="font-semibold text-foreground tabular-nums">
                                                        {formatRupiah(
                                                            payment.amount,
                                                        )}
                                                    </span>
                                                </div>
                                                {payment.paid_at && (
                                                    <div className="text-xs text-muted-foreground">
                                                        Dibayar:{' '}
                                                        {formatDateTime(
                                                            payment.paid_at,
                                                        )}
                                                    </div>
                                                )}
                                                {payment.recorded_by && (
                                                    <div className="text-xs text-muted-foreground">
                                                        Dicatat oleh:{' '}
                                                        {
                                                            payment.recorded_by
                                                                .name
                                                        }
                                                    </div>
                                                )}
                                                {payment.notes && (
                                                    <div className="text-xs text-muted-foreground">
                                                        {payment.notes}
                                                    </div>
                                                )}
                                                {payment.status ===
                                                    'settlement' && (
                                                    <div className="pt-1">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="h-7 text-xs"
                                                            asChild
                                                        >
                                                            <Link
                                                                href={PaymentReceiptController.showAdmin.url(
                                                                    payment.id,
                                                                )}
                                                            >
                                                                <Receipt data-icon="inline-start" />
                                                                Lihat Struk Digital
                                                            </Link>
                                                        </Button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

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
