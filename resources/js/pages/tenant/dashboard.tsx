import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BedDouble,
    Calendar,
    CheckCircle2,
    CreditCard,
    FileText,
    Megaphone,
    MessageCircle,
    Phone,
    Pin,
    Plus,
    Receipt,
    Wrench,
} from 'lucide-react';
import { useState } from 'react';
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
import type { Auth } from '@/types';
import { index as tenantAnnouncements } from '@/routes/tenant/announcements';
import { index as tenantInvoices } from '@/routes/tenant/invoices';
import { index as tenantRooms } from '@/routes/tenant/rooms';
import { index as tenantTickets } from '@/routes/tenant/tickets';
import { TenantTicketSheet } from './components/tenant-ticket-sheet';
import type {
    ContactPersonInfo,
    TenantAnnouncementItem,
    TenantInvoiceItem,
    TenantLeaseInfo,
    TenantPortalPermissions,
    TenantTicketItem,
} from './types';

interface Props {
    activeLease: TenantLeaseInfo | null;
    invoices: TenantInvoiceItem[];
    tickets: TenantTicketItem[];
    announcements: TenantAnnouncementItem[];
    contactPerson: ContactPersonInfo;
    can: TenantPortalPermissions;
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

const TICKET_STATUS_MAP: Record<
    TenantTicketItem['status'],
    { label: string; variant: 'default' | 'secondary' | 'outline' }
> = {
    open: { label: 'Menunggu', variant: 'outline' },
    in_progress: { label: 'Diproses', variant: 'secondary' },
    resolved: { label: 'Selesai', variant: 'default' },
    closed: { label: 'Ditutup', variant: 'secondary' },
};

export default function TenantDashboard({
    activeLease,
    invoices,
    tickets,
    announcements,
    contactPerson,
    can,
}: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const [ticketSheetOpen, setTicketSheetOpen] = useState(false);

    const unpaidInvoices = invoices.filter((inv) => inv.status !== 'paid');
    const paidInvoices = invoices.filter((inv) => inv.status === 'paid');
    const activeTicketsCount = tickets.filter(
        (t) => t.status === 'open' || t.status === 'in_progress',
    ).length;

    return (
        <>
            <Head title="Portal Penghuni" />

            {/* Hero Welcome Bar */}
            <section
                id="beranda"
                className="flex scroll-mt-20 flex-col justify-between gap-4 rounded-xl border bg-card p-6 sm:flex-row sm:items-center"
            >
                <div className="flex flex-col gap-1">
                    <span className="text-xs font-medium uppercase tracking-wider text-primary">
                        Beranda Penghuni
                    </span>
                    <h1 className="text-2xl font-bold tracking-tight">
                        Halo, {auth.user.name}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Pantau tagihan sewa, status kamar, pengumuman kos, dan keluhan fasilitas dalam satu tempat.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {unpaidInvoices.length > 0 && can.view_invoices && (
                        <Button size="sm" variant="outline" asChild>
                            <Link href={tenantInvoices()}>
                                <Receipt data-icon="inline-start" />
                                {unpaidInvoices.length} Tagihan Aktif
                            </Link>
                        </Button>
                    )}
                    {can.create_ticket && (
                        <Button
                            size="sm"
                            onClick={() => setTicketSheetOpen(true)}
                        >
                            <Plus data-icon="inline-start" />
                            Ajukan Komplain
                        </Button>
                    )}
                </div>
            </section>

            {/* Main 12-Column Desktop Bento Grid */}
            <div className="grid gap-6 lg:grid-cols-12">
                {/* Left Primary Column (8 cols on desktop) */}
                <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
                    {can.view_invoices && (
                        <Card id="tagihan" className="min-w-0 scroll-mt-20">
                            <CardHeader>
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="min-w-0">
                                        <CardTitle className="flex items-center gap-2 text-base">
                                            <Receipt className="size-4 text-primary" />
                                            Tagihan Sewa Anda
                                        </CardTitle>
                                        <CardDescription>
                                            Selesaikan tagihan sebelum jatuh tempo secara online atau melalui penjaga kos.
                                        </CardDescription>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {unpaidInvoices.length > 0 && (
                                            <Badge variant="destructive">
                                                {unpaidInvoices.length} Belum Lunas
                                            </Badge>
                                        )}
                                        <Button variant="ghost" size="sm" asChild>
                                            <Link href={tenantInvoices()}>
                                                Semua
                                                <ArrowRight data-icon="inline-end" />
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-4">
                                {invoices.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed py-8 text-center">
                                        <CheckCircle2 className="size-6 text-emerald-500" />
                                        <p className="text-sm font-medium">
                                            Belum ada tagihan
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Tagihan bulanan Anda akan muncul di sini.
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        {unpaidInvoices.map((inv) => {
                                            const badge =
                                                INVOICE_STATUS_MAP[inv.status];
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
                                                            <Badge
                                                                variant={
                                                                    badge.variant
                                                                }
                                                            >
                                                                {badge.label}
                                                            </Badge>
                                                        </div>
                                                        <p className="text-xs text-muted-foreground">
                                                            Periode{' '}
                                                            {inv.period_month} ·
                                                            Jatuh tempo{' '}
                                                            {formatDate(
                                                                inv.due_date,
                                                            )}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                                                        <span className="text-lg font-bold tabular-nums">
                                                            {formatRupiah(
                                                                inv.total_amount,
                                                            )}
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
                                        })}

                                        {paidInvoices.length > 0 && (
                                            <div className="flex flex-col gap-2">
                                                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                    Riwayat Lunas
                                                </p>
                                                <div className="flex flex-col divide-y rounded-lg border">
                                                    {paidInvoices.map((inv) => (
                                                        <div
                                                            key={inv.id}
                                                            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                                                        >
                                                            <div className="min-w-0">
                                                                <p className="font-medium">
                                                                    {
                                                                        inv.invoice_number
                                                                    }{' '}
                                                                    ·{' '}
                                                                    {
                                                                        inv.period_month
                                                                    }
                                                                </p>
                                                                <p className="text-xs text-muted-foreground">
                                                                    Dibayar{' '}
                                                                    {formatDate(
                                                                        inv.paid_at,
                                                                    )}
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
                                            </div>
                                        )}
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    )}

                    {can.view_tickets && (
                        <Card id="komplain" className="min-w-0 flex-1 scroll-mt-20">
                            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="flex min-w-0 flex-col gap-1">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <Wrench className="size-4 text-primary" />
                                        Komplain & Perbaikan
                                        {activeTicketsCount > 0 && (
                                            <Badge variant="secondary">
                                                {activeTicketsCount} Aktif
                                            </Badge>
                                        )}
                                    </CardTitle>
                                    <CardDescription>
                                        Pantau progres penanganan keluhan fasilitas kamar Anda.
                                    </CardDescription>
                                </div>
                                <div className="flex items-center gap-2">
                                    {can.create_ticket && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setTicketSheetOpen(true)}
                                        >
                                            <Plus data-icon="inline-start" />
                                            Baru
                                        </Button>
                                    )}
                                    <Button variant="ghost" size="sm" asChild>
                                        <Link href={tenantTickets()}>
                                            Semua
                                            <ArrowRight data-icon="inline-end" />
                                        </Link>
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent
                                className={`grid gap-3 ${tickets.length > 1 ? 'sm:grid-cols-2' : 'grid-cols-1'}`}
                            >
                                {tickets.length === 0 ? (
                                    <p className="col-span-full py-6 text-center text-sm text-muted-foreground">
                                        Belum ada komplain yang Anda kirim.
                                    </p>
                                ) : (
                                    tickets.map((ticket) => {
                                        const badge =
                                            TICKET_STATUS_MAP[ticket.status];
                                        return (
                                            <div
                                                key={ticket.id}
                                                className="flex flex-col justify-between gap-2 rounded-lg border p-3.5"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div>
                                                        <p className="text-sm font-semibold">
                                                            {ticket.title}
                                                        </p>
                                                        <p className="font-mono text-[11px] text-muted-foreground">
                                                            {ticket.ticket_number}{' '}
                                                            ·{' '}
                                                            {formatDate(
                                                                ticket.created_at,
                                                            )}
                                                        </p>
                                                    </div>
                                                    <Badge variant={badge.variant}>
                                                        {badge.label}
                                                    </Badge>
                                                </div>
                                                {ticket.resolution_notes && (
                                                    <p className="rounded bg-muted/50 px-2.5 py-1.5 text-xs text-muted-foreground">
                                                        Catatan:{' '}
                                                        {ticket.resolution_notes}
                                                    </p>
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Right Secondary Column (4 cols on desktop) */}
                <div className="flex min-w-0 flex-col gap-6 lg:col-span-4">
                    <Card>
                        <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <BedDouble className="size-4 text-primary" />
                                    Kamar & Kontrak
                                </CardTitle>
                                <div className="flex items-center gap-2">
                                    {activeLease && (
                                        <Badge variant="secondary">
                                            {activeLease.status === 'active'
                                                ? 'Aktif'
                                                : 'Booking'}
                                        </Badge>
                                    )}
                                    <Button variant="ghost" size="sm" asChild>
                                        <Link href={tenantRooms()}>
                                            Daftar Kamar
                                            <ArrowRight data-icon="inline-end" />
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {activeLease ? (
                                <div className="flex flex-col gap-3">
                                    <div>
                                        <p className="text-2xl font-bold tracking-tight">
                                            Kamar {activeLease.room_code}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            {activeLease.room_type} · Lantai{' '}
                                            {activeLease.room_floor}
                                        </p>
                                    </div>
                                    <div className="flex items-center justify-between rounded-lg border bg-muted/20 px-3.5 py-2.5 text-sm">
                                        <span className="text-muted-foreground">
                                            Tarif Bulanan
                                        </span>
                                        <span className="font-semibold tabular-nums text-primary">
                                            {formatRupiah(
                                                activeLease.monthly_rent,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                                        <span className="flex items-center gap-1">
                                            <Calendar className="size-3.5" />
                                            Mulai{' '}
                                            {formatDate(activeLease.start_date)}
                                        </span>
                                        <span>
                                            Jatuh tempo tgl{' '}
                                            {activeLease.billing_day}
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    Belum ada kontrak kamar aktif.
                                </p>
                            )}
                        </CardContent>
                    </Card>

                    {contactPerson.phone && (
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Phone className="size-4 text-primary" />
                                    Butuh Bantuan / Info?
                                </CardTitle>
                                <CardDescription>
                                    Hubungi {contactPerson.name} untuk pertanyaan, jadwal kunjungan, atau booking kamar.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex flex-wrap gap-2">
                                {contactPerson.whatsapp_number && (
                                    <Button size="sm" className="flex-1" asChild>
                                        <a
                                            href={`https://wa.me/${contactPerson.whatsapp_number}?text=${encodeURIComponent(`Halo ${contactPerson.name}, saya butuh bantuan terkait informasi kos.`)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <MessageCircle data-icon="inline-start" />
                                            Chat WhatsApp
                                        </a>
                                    </Button>
                                )}
                                <Button
                                    size="sm"
                                    variant="outline"
                                    asChild
                                >
                                    <a href={`tel:${contactPerson.phone}`}>
                                        <Phone data-icon="inline-start" />
                                        {contactPerson.phone}
                                    </a>
                                </Button>
                            </CardContent>
                        </Card>
                    )}

                    {can.view_announcements && (
                        <Card id="pengumuman" className="min-w-0 flex-1 scroll-mt-20">
                            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <Megaphone className="size-4 text-primary" />
                                        Pengumuman Kos
                                    </CardTitle>
                                    <CardDescription>
                                        Informasi terbaru dari pengelola kos.
                                    </CardDescription>
                                </div>
                                <Button variant="ghost" size="sm" asChild>
                                    <Link href={tenantAnnouncements()}>
                                        Semua
                                        <ArrowRight data-icon="inline-end" />
                                    </Link>
                                </Button>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-3">
                                {announcements.length === 0 ? (
                                    <p className="py-6 text-center text-sm text-muted-foreground">
                                        Belum ada pengumuman terbaru.
                                    </p>
                                ) : (
                                    announcements.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex flex-col gap-1.5 rounded-lg border p-3.5"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="text-sm font-semibold">
                                                    {item.title}
                                                </p>
                                                {item.is_pinned && (
                                                    <Badge
                                                        variant="secondary"
                                                        className="shrink-0 gap-1 text-[10px]"
                                                    >
                                                        <Pin className="size-3" />
                                                        Penting
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-xs leading-relaxed text-muted-foreground">
                                                {item.content}
                                            </p>
                                            <span className="text-[11px] text-muted-foreground">
                                                {formatDate(item.published_at)}
                                            </span>
                                        </div>
                                    ))
                                )}
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>

            <TenantTicketSheet
                open={ticketSheetOpen}
                onOpenChange={setTicketSheetOpen}
            />
        </>
    );
}
