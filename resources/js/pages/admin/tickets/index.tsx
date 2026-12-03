import { Head, router, usePage } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import TicketController from '@/actions/App/Http/Controllers/Admin/TicketController';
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
import { index as ticketsIndex } from '@/routes/admin/tickets';
import type { Auth } from '@/types';
import { getTicketColumns } from './components/ticket-columns';
import { TicketDetailSheet } from './components/ticket-detail-sheet';
import { TicketFormSheet } from './components/ticket-form-sheet';
import type {
    ActiveLeaseOption,
    StaffOption,
    TicketFilters,
    TicketItem,
    TicketStats,
} from './types';
import { TICKET_CATEGORY_LABELS } from './types';

export default function TicketsIndex({
    tickets,
    activeLeases,
    staffUsers,
    stats,
    filters,
}: {
    tickets: PaginatedData<TicketItem>;
    activeLeases: ActiveLeaseOption[];
    staffUsers: StaffOption[];
    stats: TicketStats;
    filters: TicketFilters;
}) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const isOwner = auth.user.role === 'owner';

    const [formOpen, setFormOpen] = useState(false);
    const [detailTicket, setDetailTicket] = useState<TicketItem | null>(null);
    const [deletingTicket, setDeletingTicket] = useState<TicketItem | null>(
        null,
    );
    const [isDeleting, setIsDeleting] = useState(false);

    const handleQueryChange = (nextQuery: TicketFilters) => {
        router.get(
            ticketsIndex().url,
            {
                search: nextQuery.search,
                status:
                    nextQuery.status && nextQuery.status !== 'all'
                        ? nextQuery.status
                        : undefined,
                priority:
                    nextQuery.priority && nextQuery.priority !== 'all'
                        ? nextQuery.priority
                        : undefined,
                category:
                    nextQuery.category && nextQuery.category !== 'all'
                        ? nextQuery.category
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

    const handleDelete = () => {
        if (!deletingTicket) {
            return;
        }

        setIsDeleting(true);
        router.delete(TicketController.destroy(deletingTicket.id).url, {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
                setDeletingTicket(null);
            },
        });
    };

    const columns = getTicketColumns({
        isOwner,
        onViewDetail: (ticket) => setDetailTicket(ticket),
        onDelete: (ticket) => setDeletingTicket(ticket),
    });

    return (
        <>
            <Head title="Tiket Komplain" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight">
                            Tiket Komplain &amp; Maintenance
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Pantau laporan kerusakan dari penghuni, tugaskan
                            staff, dan lacak penyelesaiannya.
                        </p>
                    </div>
                    <Button type="button" onClick={() => setFormOpen(true)}>
                        <Plus className="mr-2 size-4" />
                        Buat Tiket
                    </Button>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                        {
                            key: 'open',
                            label: 'Terbuka',
                            count: stats.open,
                            dot: 'bg-amber-500/80',
                        },
                        {
                            key: 'in_progress',
                            label: 'Diproses',
                            count: stats.in_progress,
                            dot: 'bg-sky-500/80',
                        },
                        {
                            key: 'resolved',
                            label: 'Selesai',
                            count: stats.resolved,
                            dot: 'bg-emerald-500/80',
                        },
                        {
                            key: 'closed',
                            label: 'Ditutup',
                            count: stats.closed,
                            dot: 'bg-muted-foreground',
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
                    paginated={tickets}
                    query={filters}
                    searchPlaceholder="Cari no. tiket, judul, atau kamar..."
                    emptyTitle="Belum ada tiket komplain"
                    emptyDescription="Laporan kerusakan dari penghuni atau staff akan muncul di sini."
                    onQueryChange={(next) =>
                        handleQueryChange({
                            ...next,
                            status: filters.status,
                            priority: filters.priority,
                            category: filters.category,
                        })
                    }
                    filtersSlot={
                        <>
                            <Select
                                value={filters.priority ?? 'all'}
                                onValueChange={(value) =>
                                    handleQueryChange({
                                        ...filters,
                                        priority: value,
                                        page: 1,
                                    })
                                }
                            >
                                <SelectTrigger className="w-[140px]">
                                    <SelectValue placeholder="Prioritas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Semua Prioritas
                                    </SelectItem>
                                    <SelectItem value="low">Rendah</SelectItem>
                                    <SelectItem value="medium">
                                        Sedang
                                    </SelectItem>
                                    <SelectItem value="high">Tinggi</SelectItem>
                                    <SelectItem value="urgent">
                                        Darurat
                                    </SelectItem>
                                </SelectContent>
                            </Select>

                            <Select
                                value={filters.category ?? 'all'}
                                onValueChange={(value) =>
                                    handleQueryChange({
                                        ...filters,
                                        category: value,
                                        page: 1,
                                    })
                                }
                            >
                                <SelectTrigger className="w-[155px]">
                                    <SelectValue placeholder="Kategori" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Semua Kategori
                                    </SelectItem>
                                    {Object.entries(TICKET_CATEGORY_LABELS).map(
                                        ([value, label]) => (
                                            <SelectItem
                                                key={value}
                                                value={value}
                                            >
                                                {label}
                                            </SelectItem>
                                        ),
                                    )}
                                </SelectContent>
                            </Select>
                        </>
                    }
                />
            </div>

            <TicketFormSheet
                open={formOpen}
                onOpenChange={setFormOpen}
                activeLeases={activeLeases}
            />

            <TicketDetailSheet
                ticket={detailTicket}
                staffUsers={staffUsers}
                onClose={() => setDetailTicket(null)}
            />

            <ConfirmDialog
                open={deletingTicket !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeletingTicket(null);
                    }
                }}
                title="Hapus Tiket Komplain?"
                description={`Tiket ${deletingTicket?.ticket_number ?? ''} akan dihapus permanen.`}
                confirmLabel="Hapus"
                processing={isDeleting}
                onConfirm={handleDelete}
            />
        </>
    );
}

TicketsIndex.layout = {
    breadcrumbs: [{ title: 'Tiket Komplain', href: ticketsIndex() }],
};
