import { Head, router } from '@inertiajs/react';
import { CalendarPlus, LogIn } from 'lucide-react';
import { useState } from 'react';
import LeaseController from '@/actions/App/Http/Controllers/Admin/LeaseController';
import { ConfirmDialog } from '@/components/kosku/confirm-dialog';
import type { PaginatedData } from '@/components/kosku/data-table';
import { DataTable } from '@/components/kosku/data-table';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { index as leasesIndex } from '@/routes/admin/leases';
import { BookingSheet } from './components/booking-sheet';
import { CheckInSheet } from './components/check-in-sheet';
import { CheckOutSheet } from './components/check-out-sheet';
import { getLeaseColumns } from './components/lease-columns';
import { LeaseDetailSheet } from './components/lease-detail-sheet';
import type {
    AvailableRoomOption,
    LeaseFilters,
    LeaseItem,
    LeaseStats,
    TenantOption,
} from './types';

export default function LeasesIndex({
    leases,
    availableRooms,
    tenants,
    stats,
    filters,
}: {
    leases: PaginatedData<LeaseItem>;
    availableRooms: AvailableRoomOption[];
    tenants: TenantOption[];
    stats: LeaseStats;
    filters: LeaseFilters;
}) {
    const [bookingOpen, setBookingOpen] = useState(false);
    const [checkInOpen, setCheckInOpen] = useState(false);
    const [checkInBookingLease, setCheckInBookingLease] =
        useState<LeaseItem | null>(null);
    const [checkOutLease, setCheckOutLease] = useState<LeaseItem | null>(null);
    const [detailLease, setDetailLease] = useState<LeaseItem | null>(null);
    const [cancellingLease, setCancellingLease] = useState<LeaseItem | null>(
        null,
    );
    const [isCancelling, setIsCancelling] = useState(false);

    const handleQueryChange = (nextQuery: LeaseFilters) => {
        router.get(
            leasesIndex().url,
            {
                search: nextQuery.search,
                status:
                    nextQuery.status && nextQuery.status !== 'all'
                        ? nextQuery.status
                        : undefined,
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

    const handleCancelBooking = () => {
        if (!cancellingLease) {
            return;
        }

        setIsCancelling(true);
        router.post(
            LeaseController.cancel(cancellingLease.id).url,
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setIsCancelling(false);
                    setCancellingLease(null);
                },
            },
        );
    };

    const columns = getLeaseColumns({
        onViewDetail: (lease) => setDetailLease(lease),
        onCheckIn: (lease) => {
            setCheckInBookingLease(lease);
            setCheckInOpen(true);
        },
        onCheckOut: (lease) => setCheckOutLease(lease),
        onCancelBooking: (lease) => setCancellingLease(lease),
    });

    return (
        <>
            <Head title="Kontrak & Sewa" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight">
                            Kontrak &amp; Sewa Kamar
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Kelola booking/DP, check-in penghuni, snapshot
                            inventaris, dan check-out beserta deposit.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setBookingOpen(true)}
                        >
                            <CalendarPlus className="mr-2 size-4" />
                            Booking / DP
                        </Button>
                        <Button
                            type="button"
                            onClick={() => {
                                setCheckInBookingLease(null);
                                setCheckInOpen(true);
                            }}
                        >
                            <LogIn className="mr-2 size-4" />
                            Check-in Langsung
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                        {
                            key: 'active',
                            label: 'Kontrak Aktif',
                            count: stats.active,
                            dot: 'bg-emerald-500/80',
                        },
                        {
                            key: 'booked',
                            label: 'Booked / DP',
                            count: stats.booked,
                            dot: 'bg-amber-500/80',
                        },
                        {
                            key: 'ended',
                            label: 'Selesai',
                            count: stats.ended,
                            dot: 'bg-muted-foreground',
                        },
                        {
                            key: 'cancelled',
                            label: 'Dibatalkan',
                            count: stats.cancelled,
                            dot: 'bg-rose-500/80',
                        },
                    ].map((pill) => {
                        const isActive = filters.status === pill.key;
                        return (
                            <Button
                                key={pill.key}
                                type="button"
                                variant="outline"
                                className={`h-auto justify-between px-4 py-3 transition-colors ${
                                    isActive
                                        ? 'border-foreground/30 bg-muted/60'
                                        : 'border-border/60 bg-card hover:bg-muted/30'
                                }`}
                                onClick={() =>
                                    handleQueryChange({
                                        ...filters,
                                        status: isActive ? 'all' : pill.key,
                                        page: 1,
                                    })
                                }
                            >
                                <span className="flex items-center gap-2 text-xs font-medium">
                                    <span
                                        className={`size-2 rounded-full ${pill.dot}`}
                                    />
                                    {pill.label}
                                </span>
                                <span className="text-base font-bold tabular-nums">
                                    {pill.count}
                                </span>
                            </Button>
                        );
                    })}
                </div>

                <DataTable
                    columns={columns}
                    paginated={leases}
                    query={filters}
                    searchPlaceholder="Cari nama penghuni atau kode kamar..."
                    emptyTitle="Belum ada kontrak sewa"
                    emptyDescription="Mulai dengan membuat Booking/DP atau Check-in penghuni baru."
                    onQueryChange={(next) =>
                        handleQueryChange({
                            ...next,
                            status: filters.status,
                        })
                    }
                    filtersSlot={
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
                                <SelectValue placeholder="Status Kontrak" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">
                                    Semua Status
                                </SelectItem>
                                <SelectItem value="active">Aktif</SelectItem>
                                <SelectItem value="booked">Booked</SelectItem>
                                <SelectItem value="ended">Selesai</SelectItem>
                                <SelectItem value="cancelled">
                                    Dibatalkan
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    }
                />
            </div>

            <BookingSheet
                open={bookingOpen}
                onOpenChange={setBookingOpen}
                availableRooms={availableRooms}
                tenants={tenants}
            />

            <CheckInSheet
                open={checkInOpen}
                onOpenChange={setCheckInOpen}
                bookingLease={checkInBookingLease}
                availableRooms={availableRooms}
                tenants={tenants}
            />

            <CheckOutSheet
                lease={checkOutLease}
                onClose={() => setCheckOutLease(null)}
            />

            <LeaseDetailSheet
                lease={detailLease}
                onClose={() => setDetailLease(null)}
            />

            <ConfirmDialog
                open={cancellingLease !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setCancellingLease(null);
                    }
                }}
                title="Batalkan Booking Kamar?"
                description={`Booking kamar ${cancellingLease?.room.code ?? ''} atas nama ${cancellingLease?.tenant.user.name ?? ''} akan dibatalkan, tagihan DP belum lunas dibatalkan, dan kamar kembali kosong.`}
                confirmLabel="Batalkan Booking"
                processing={isCancelling}
                onConfirm={handleCancelBooking}
            />
        </>
    );
}

LeasesIndex.layout = {
    breadcrumbs: [{ title: 'Kontrak & Sewa', href: leasesIndex() }],
};
