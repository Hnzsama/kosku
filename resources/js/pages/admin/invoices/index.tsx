import { Head, router, usePage } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import InvoiceController from '@/actions/App/Http/Controllers/Admin/InvoiceController';
import { ConfirmDialog } from '@/components/kosku/confirm-dialog';
import type { PaginatedData } from '@/components/kosku/data-table';
import { DataTable } from '@/components/kosku/data-table';
import { DateRangeFilter } from '@/components/kosku/date-range-filter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { formatRupiah } from '@/lib/format';
import { index as invoicesIndex } from '@/routes/admin/invoices';
import type { Auth } from '@/types';
import { CreateInvoiceSheet } from './components/create-invoice-sheet';
import { getInvoiceColumns } from './components/invoice-columns';
import { InvoiceDetailSheet } from './components/invoice-detail-sheet';
import { ManualPaymentSheet } from './components/manual-payment-sheet';
import type {
    ActiveLeaseOption,
    InvoiceFilters,
    InvoiceItem,
    InvoiceStats,
} from './types';

export default function InvoicesIndex({
    invoices,
    activeLeases,
    stats,
    filters,
}: {
    invoices: PaginatedData<InvoiceItem>;
    activeLeases: ActiveLeaseOption[];
    stats: InvoiceStats;
    filters: InvoiceFilters;
}) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const isOwner = auth.user.role === 'owner';

    const [createOpen, setCreateOpen] = useState(false);
    const [payingInvoice, setPayingInvoice] = useState<InvoiceItem | null>(
        null,
    );
    const [detailInvoice, setDetailInvoice] = useState<InvoiceItem | null>(
        null,
    );
    const [cancellingInvoice, setCancellingInvoice] =
        useState<InvoiceItem | null>(null);
    const [isCancelling, setIsCancelling] = useState(false);

    const handleQueryChange = (nextQuery: InvoiceFilters) => {
        router.get(
            invoicesIndex().url,
            {
                search: nextQuery.search,
                status:
                    nextQuery.status && nextQuery.status !== 'all'
                        ? nextQuery.status
                        : undefined,
                type:
                    nextQuery.type && nextQuery.type !== 'all'
                        ? nextQuery.type
                        : undefined,
                date_preset:
                    nextQuery.date_preset && nextQuery.date_preset !== 'all'
                        ? nextQuery.date_preset
                        : undefined,
                date_from: nextQuery.date_from || undefined,
                date_to: nextQuery.date_to || undefined,
                sort: nextQuery.sort,
                direction: nextQuery.direction,
                per_page: nextQuery.per_page,
                page: nextQuery.page,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleCancelInvoice = () => {
        if (!cancellingInvoice) {
            return;
        }

        setIsCancelling(true);
        router.post(
            InvoiceController.cancel(cancellingInvoice.id).url,
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setIsCancelling(false);
                    setCancellingInvoice(null);
                },
            },
        );
    };

    const columns = getInvoiceColumns({
        isOwner,
        onViewDetail: (inv) => setDetailInvoice(inv),
        onRecordPayment: (inv) => setPayingInvoice(inv),
        onCancel: (inv) => setCancellingInvoice(inv),
    });

    return (
        <>
            <Head title="Tagihan & Pembayaran" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight">
                            Tagihan &amp; Pembayaran
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Pantau tagihan sewa bulanan, catat pembayaran tunai/transfer,
                            dan cek transaksi Midtrans.
                        </p>
                    </div>
                    <Button type="button" onClick={() => setCreateOpen(true)}>
                        <Plus className="mr-2 size-4" />
                        Buat Tagihan Manual
                    </Button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Card className="border-border/70">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Menunggu Pembayaran
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold tabular-nums">
                                {formatRupiah(stats.unpaid_total)}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Menunggak (Overdue)
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
                                {formatRupiah(stats.overdue_total)}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Lunas Bulan Ini
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                                {formatRupiah(stats.paid_this_month)}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <DataTable
                    columns={columns}
                    paginated={invoices}
                    query={filters}
                    searchPlaceholder="Cari no. invoice, penghuni, atau kamar..."
                    emptyTitle="Belum ada tagihan"
                    emptyDescription="Tagihan otomatis terbit saat check-in atau melalui Scheduler bulanan."
                    onQueryChange={(next) =>
                        handleQueryChange({
                            ...next,
                            status: filters.status,
                            type: filters.type,
                            date_preset: filters.date_preset,
                            date_from: filters.date_from,
                            date_to: filters.date_to,
                        })
                    }
                    filtersSlot={
                        <>
                            <DateRangeFilter
                                value={{
                                    date_preset: filters.date_preset ?? 'all',
                                    date_from: filters.date_from ?? undefined,
                                    date_to: filters.date_to ?? undefined,
                                }}
                                onChange={(nextDate) =>
                                    handleQueryChange({
                                        ...filters,
                                        date_preset: nextDate.date_preset,
                                        date_from: nextDate.date_from,
                                        date_to: nextDate.date_to,
                                        page: 1,
                                    })
                                }
                            />

                            <Select
                                value={filters.status ?? 'all'}
                                onValueChange={(value) =>
                                    handleQueryChange({
                                        ...filters,
                                        status: value,
                                        page: 1,
                                    })
                                }
                            >
                                <SelectTrigger className="w-[155px]">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Semua Status
                                    </SelectItem>
                                    <SelectItem value="unpaid">
                                        Belum Bayar
                                    </SelectItem>
                                    <SelectItem value="pending_payment">
                                        Menunggu Verifikasi
                                    </SelectItem>
                                    <SelectItem value="overdue">
                                        Jatuh Tempo
                                    </SelectItem>
                                    <SelectItem value="paid">Lunas</SelectItem>
                                    <SelectItem value="cancelled">
                                        Dibatalkan
                                    </SelectItem>
                                </SelectContent>
                            </Select>

                            <Select
                                value={filters.type ?? 'all'}
                                onValueChange={(value) =>
                                    handleQueryChange({
                                        ...filters,
                                        type: value,
                                        page: 1,
                                    })
                                }
                            >
                                <SelectTrigger className="w-[150px]">
                                    <SelectValue placeholder="Jenis" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Semua Jenis
                                    </SelectItem>
                                    <SelectItem value="monthly_rent">
                                        Sewa Bulanan
                                    </SelectItem>
                                    <SelectItem value="prorate_rent">
                                        Sewa Prorata
                                    </SelectItem>
                                    <SelectItem value="booking_dp">
                                        DP Booking
                                    </SelectItem>
                                    <SelectItem value="deposit">
                                        Deposit
                                    </SelectItem>
                                    <SelectItem value="penalty">
                                        Denda
                                    </SelectItem>
                                    <SelectItem value="other">
                                        Lainnya
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </>
                    }
                />
            </div>

            <CreateInvoiceSheet
                open={createOpen}
                onOpenChange={setCreateOpen}
                activeLeases={activeLeases}
            />

            <ManualPaymentSheet
                invoice={payingInvoice}
                onClose={() => setPayingInvoice(null)}
            />

            <InvoiceDetailSheet
                invoice={detailInvoice}
                onClose={() => setDetailInvoice(null)}
            />

            <ConfirmDialog
                open={cancellingInvoice !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setCancellingInvoice(null);
                    }
                }}
                title="Batalkan Tagihan?"
                description={`Tagihan ${cancellingInvoice?.invoice_number ?? ''} akan dibatalkan permanen.`}
                confirmLabel="Batalkan Tagihan"
                processing={isCancelling}
                onConfirm={handleCancelInvoice}
            />
        </>
    );
}

InvoicesIndex.layout = {
    breadcrumbs: [{ title: 'Tagihan & Pembayaran', href: invoicesIndex() }],
};
