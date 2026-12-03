import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowDownLeft,
    ArrowRight,
    ArrowUpRight,
    BedDouble,
    BellRing,
    DoorOpen,
    Megaphone,
    Pin,
    Receipt,
    Scale,
    Wrench,
} from 'lucide-react';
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
import { dashboard as adminDashboard } from '@/routes/admin';
import { index as announcementsIndex } from '@/routes/admin/announcements';
import { index as expensesIndex } from '@/routes/admin/expenses';
import { index as invoicesIndex } from '@/routes/admin/invoices';
import { index as leasesIndex } from '@/routes/admin/leases';
import { index as notificationsIndex } from '@/routes/admin/notifications';
import { index as roomsIndex } from '@/routes/admin/rooms';
import { index as ticketsIndex } from '@/routes/admin/tickets';
import type { Auth } from '@/types';
import { DashboardCashFlowChart } from './dashboard/components/dashboard-cash-flow-chart';
import { DashboardInvoiceChart } from './dashboard/components/dashboard-invoice-chart';
import { DashboardOccupancyChart } from './dashboard/components/dashboard-occupancy-chart';
import { DashboardRoomTypeChart } from './dashboard/components/dashboard-room-type-chart';
import type {
    CashFlowTrendPoint,
    DashboardAnnouncementItem,
    DashboardInvoiceItem,
    DashboardPaymentItem,
    DashboardTicketItem,
    FinanceSummary,
    InvoiceBreakdownItem,
    OccupancySummary,
    OperationsSummary,
    RoomTypeOccupancyItem,
} from './dashboard/types';

interface Props {
    occupancy: OccupancySummary;
    finance: FinanceSummary;
    operations: OperationsSummary;
    cashFlowTrend: CashFlowTrendPoint[];
    invoiceBreakdown: InvoiceBreakdownItem[];
    roomTypeOccupancy: RoomTypeOccupancyItem[];
    overdueInvoices: DashboardInvoiceItem[];
    recentPayments: DashboardPaymentItem[];
    openTickets: DashboardTicketItem[];
    announcements: DashboardAnnouncementItem[];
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

const METHOD_LABELS: Record<string, string> = {
    cash: 'Tunai',
    bank_transfer: 'Transfer',
    qris: 'QRIS',
    virtual_account: 'VA',
    ewallet: 'E-Wallet',
    midtrans_snap: 'Midtrans',
};

const PRIORITY_LABELS: Record<string, string> = {
    low: 'Rendah',
    medium: 'Sedang',
    high: 'Tinggi',
    urgent: 'Mendesak',
};

export default function AdminDashboard({
    occupancy,
    finance,
    operations,
    cashFlowTrend,
    invoiceBreakdown,
    roomTypeOccupancy,
    overdueInvoices,
    recentPayments,
    openTickets,
    announcements,
}: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const isOwner = auth.user.role === 'owner';

    return (
        <>
            <Head title="Dashboard Admin" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-semibold tracking-tight">
                                Selamat datang, {auth.user.name}
                            </h1>
                            <Badge variant="secondary" className="uppercase">
                                {auth.user.role}
                            </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Ringkasan operasional, hunian kamar, keuangan, dan tiket KosKu.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="outline" size="sm" asChild>
                            <Link href={roomsIndex()}>
                                <DoorOpen data-icon="inline-start" />
                                Kamar
                            </Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                            <Link href={leasesIndex()}>
                                <BedDouble data-icon="inline-start" />
                                Sewa & Check-in
                            </Link>
                        </Button>
                        <Button size="sm" asChild>
                            <Link href={invoicesIndex()}>
                                <Receipt data-icon="inline-start" />
                                Tagihan & Bayar
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Top 3 Financial KPI Cards */}
                <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardContent className="flex items-center justify-between p-5">
                            <div className="flex flex-col gap-1">
                                <span className="text-xs font-medium text-muted-foreground">
                                    Pemasukan ({finance.month_label})
                                </span>
                                <span className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                                    {formatRupiah(finance.income_this_month)}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    Kontrak aktif: {occupancy.active_leases} · Booking:{' '}
                                    {occupancy.upcoming_bookings}
                                </span>
                            </div>
                            <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <ArrowDownLeft className="size-5" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="flex items-center justify-between p-5">
                            <div className="flex flex-col gap-1">
                                <span className="text-xs font-medium text-muted-foreground">
                                    Pengeluaran ({finance.month_label})
                                </span>
                                <span className="text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                                    {formatRupiah(finance.expense_this_month)}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    Piutang aktif: {finance.unpaid_invoices_count} tagihan
                                </span>
                            </div>
                            <div className="flex size-10 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                                <ArrowUpRight className="size-5" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="flex items-center justify-between p-5">
                            <div className="flex flex-col gap-1">
                                <span className="text-xs font-medium text-muted-foreground">
                                    Arus Kas Bersih ({finance.month_label})
                                </span>
                                <span
                                    className={`text-2xl font-bold tabular-nums ${
                                        finance.net_this_month >= 0
                                            ? 'text-primary'
                                            : 'text-rose-600 dark:text-rose-400'
                                    }`}
                                >
                                    {finance.net_this_month >= 0 ? '+' : ''}
                                    {formatRupiah(finance.net_this_month)}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    Belum lunas: {formatRupiah(finance.unpaid_invoices_amount)}
                                </span>
                            </div>
                            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Scale className="size-5" />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Row 2: Area Chart (6-Month Cash Flow) + Radial Gauge (Occupancy) */}
                <div className="grid gap-4 lg:grid-cols-3">
                    <DashboardCashFlowChart
                        data={cashFlowTrend}
                        isOwner={isOwner}
                    />
                    <DashboardOccupancyChart occupancy={occupancy} />
                </div>

                {/* Row 3: Donut Chart (Invoice Status) + Horizontal Bar Chart (Room Types) + Operations */}
                <div className="grid gap-4 lg:grid-cols-3">
                    <DashboardInvoiceChart data={invoiceBreakdown} />
                    <DashboardRoomTypeChart data={roomTypeOccupancy} />

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                Ringkasan Operasional
                            </CardTitle>
                            <CardDescription>
                                Status tiket komplain, notifikasi, & pengumuman.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-4">
                            <div className="flex flex-col gap-2">
                                <Link
                                    href={ticketsIndex()}
                                    className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/40"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <Wrench className="size-4 text-amber-500" />
                                        <span className="text-sm font-medium">
                                            Tiket Komplain Aktif
                                        </span>
                                    </div>
                                    <Badge variant="secondary" className="tabular-nums">
                                        {operations.open_tickets_count +
                                            operations.in_progress_tickets_count}
                                    </Badge>
                                </Link>

                                <Link
                                    href={notificationsIndex()}
                                    className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/40"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <BellRing className="size-4 text-rose-500" />
                                        <span className="text-sm font-medium">
                                            Notifikasi Gagal
                                        </span>
                                    </div>
                                    <Badge
                                        variant={
                                            operations.failed_notifications_count > 0
                                                ? 'destructive'
                                                : 'secondary'
                                        }
                                        className="tabular-nums"
                                    >
                                        {operations.failed_notifications_count}
                                    </Badge>
                                </Link>

                                <Link
                                    href={expensesIndex()}
                                    className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/40"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <ArrowUpRight className="size-4 text-muted-foreground" />
                                        <span className="text-sm font-medium">
                                            Catat Pengeluaran
                                        </span>
                                    </div>
                                    <ArrowRight className="size-4 text-muted-foreground" />
                                </Link>
                            </div>

                            <Separator />

                            <div className="flex flex-col gap-2">
                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                        <Megaphone className="size-3.5" />
                                        Pengumuman Aktif (
                                        {operations.active_announcements_count})
                                    </span>
                                    <Link
                                        href={announcementsIndex()}
                                        className="text-xs text-primary hover:underline"
                                    >
                                        Kelola
                                    </Link>
                                </div>
                                {announcements.length === 0 ? (
                                    <p className="text-xs text-muted-foreground">
                                        Belum ada pengumuman aktif.
                                    </p>
                                ) : (
                                    <div className="flex flex-col gap-1.5">
                                        {announcements.map((item) => (
                                            <div
                                                key={item.id}
                                                className="flex items-center justify-between gap-2 text-xs"
                                            >
                                                <span className="flex min-w-0 items-center gap-1.5 truncate font-medium">
                                                    {item.is_pinned && (
                                                        <Pin className="size-3 shrink-0 text-primary" />
                                                    )}
                                                    <span className="truncate">
                                                        {item.title}
                                                    </span>
                                                </span>
                                                <span className="shrink-0 text-muted-foreground">
                                                    {formatDate(item.published_at)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Bottom Actionable Lists */}
                <div className="grid gap-4 lg:grid-cols-3">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between gap-2">
                            <div>
                                <CardTitle className="text-base">
                                    Tagihan Perlu Tindak Lanjut
                                </CardTitle>
                                <CardDescription>
                                    Prioritas jatuh tempo terdekat.
                                </CardDescription>
                            </div>
                            <Button variant="ghost" size="sm" asChild>
                                <Link href={invoicesIndex()}>
                                    Semua
                                    <ArrowRight data-icon="inline-end" />
                                </Link>
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {overdueInvoices.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    Semua tagihan sudah lunas.
                                </p>
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {overdueInvoices.map((inv) => (
                                        <div
                                            key={inv.id}
                                            className="flex items-center justify-between gap-3 border-b pb-2.5 last:border-b-0 last:pb-0"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium">
                                                    {inv.tenant_name} · {inv.room_code}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {inv.invoice_number} · JT{' '}
                                                    {formatDate(inv.due_date)}
                                                </p>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <p className="text-sm font-semibold tabular-nums">
                                                    {formatRupiah(inv.total_amount)}
                                                </p>
                                                {inv.status === 'overdue' && (
                                                    <Badge
                                                        variant="destructive"
                                                        className="text-[10px]"
                                                    >
                                                        Terlambat
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between gap-2">
                            <div>
                                <CardTitle className="text-base">
                                    Pembayaran Masuk Terbaru
                                </CardTitle>
                                <CardDescription>
                                    5 transaksi pelunasan terakhir.
                                </CardDescription>
                            </div>
                            <Button variant="ghost" size="sm" asChild>
                                <Link href={invoicesIndex()}>
                                    Semua
                                    <ArrowRight data-icon="inline-end" />
                                </Link>
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {recentPayments.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    Belum ada pembayaran tercatat.
                                </p>
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {recentPayments.map((pay) => (
                                        <div
                                            key={pay.id}
                                            className="flex items-center justify-between gap-3 border-b pb-2.5 last:border-b-0 last:pb-0"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium">
                                                    {pay.tenant_name} · {pay.room_code}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {pay.invoice_number} ·{' '}
                                                    {formatDate(pay.paid_at)}
                                                </p>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <p className="text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                                                    +{formatRupiah(pay.amount)}
                                                </p>
                                                <Badge
                                                    variant="secondary"
                                                    className="text-[10px]"
                                                >
                                                    {METHOD_LABELS[pay.method] ??
                                                        pay.method}
                                                </Badge>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between gap-2">
                            <div>
                                <CardTitle className="text-base">
                                    Tiket Komplain Aktif
                                </CardTitle>
                                <CardDescription>
                                    Laporan kerusakan yang perlu ditangani.
                                </CardDescription>
                            </div>
                            <Button variant="ghost" size="sm" asChild>
                                <Link href={ticketsIndex()}>
                                    Semua
                                    <ArrowRight data-icon="inline-end" />
                                </Link>
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {openTickets.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    Tidak ada tiket komplain aktif.
                                </p>
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {openTickets.map((ticket) => (
                                        <div
                                            key={ticket.id}
                                            className="flex items-center justify-between gap-3 border-b pb-2.5 last:border-b-0 last:pb-0"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium">
                                                    {ticket.title}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {ticket.ticket_number} · Kamar{' '}
                                                    {ticket.room_code}
                                                </p>
                                            </div>
                                            <Badge
                                                variant={
                                                    ticket.priority === 'urgent' ||
                                                    ticket.priority === 'high'
                                                        ? 'destructive'
                                                        : 'outline'
                                                }
                                                className="shrink-0 text-[10px]"
                                            >
                                                {PRIORITY_LABELS[ticket.priority] ??
                                                    ticket.priority}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

AdminDashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Admin',
            href: adminDashboard(),
        },
    ],
};
