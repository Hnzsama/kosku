import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import NotificationLogController from '@/actions/App/Http/Controllers/Admin/NotificationLogController';
import type { PaginatedData } from '@/components/kosku/data-table';
import { DataTable } from '@/components/kosku/data-table';
import { DateRangeFilter } from '@/components/kosku/date-range-filter';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { index as notificationsIndex } from '@/routes/admin/notifications';
import type { Auth } from '@/types';
import { getNotificationLogColumns } from './components/notification-log-columns';
import { NotificationLogDetailSheet } from './components/notification-log-detail-sheet';
import type {
    NotificationLogFilters,
    NotificationLogItem,
    NotificationLogStats,
} from './types';

export default function NotificationLogsIndex({
    logs,
    stats,
    filters,
}: {
    logs: PaginatedData<NotificationLogItem>;
    stats: NotificationLogStats;
    filters: NotificationLogFilters;
}) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const isOwner = auth.user.role === 'owner';

    const [detailLog, setDetailLog] = useState<NotificationLogItem | null>(
        null,
    );

    const handleQueryChange = (nextQuery: NotificationLogFilters) => {
        router.get(
            notificationsIndex().url,
            {
                search: nextQuery.search,
                channel:
                    nextQuery.channel && nextQuery.channel !== 'all'
                        ? nextQuery.channel
                        : undefined,
                status:
                    nextQuery.status && nextQuery.status !== 'all'
                        ? nextQuery.status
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

    const handleRetry = (log: NotificationLogItem) => {
        router.post(
            NotificationLogController.retry(log.id).url,
            {},
            { preserveScroll: true },
        );
    };

    const columns = getNotificationLogColumns({
        isOwner,
        onViewDetail: (log) => setDetailLog(log),
        onRetry: handleRetry,
    });

    return (
        <>
            <Head title="Log Notifikasi" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="text-xl font-semibold tracking-tight">
                        Log Notifikasi Pembayaran
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Pantau riwayat pengiriman notifikasi Email &amp;
                        WhatsApp beserta status antrean dan error.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                        {
                            key: 'all',
                            label: 'Total Log',
                            count: stats.total,
                            dot: 'bg-foreground/70',
                        },
                        {
                            key: 'sent',
                            label: 'Terkirim',
                            count: stats.sent,
                            dot: 'bg-emerald-500/80',
                        },
                        {
                            key: 'queued',
                            label: 'Antrean',
                            count: stats.queued,
                            dot: 'bg-amber-500/80',
                        },
                        {
                            key: 'failed',
                            label: 'Gagal',
                            count: stats.failed,
                            dot: 'bg-rose-500/80',
                        },
                    ].map((pill) => {
                        const isActive = (filters.status ?? 'all') === pill.key;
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
                                        status: pill.key,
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
                    paginated={logs}
                    query={filters}
                    searchPlaceholder="Cari penerima, template, atau no. invoice..."
                    emptyTitle="Belum ada log notifikasi"
                    emptyDescription="Riwayat pengiriman pengingat Email dan WhatsApp akan tercatat di sini."
                    onQueryChange={(next) =>
                        handleQueryChange({
                            ...next,
                            channel: filters.channel,
                            status: filters.status,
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
                                value={filters.channel ?? 'all'}
                                onValueChange={(value) =>
                                    handleQueryChange({
                                        ...filters,
                                        channel: value,
                                        page: 1,
                                    })
                                }
                            >
                                <SelectTrigger className="w-[140px]">
                                    <SelectValue placeholder="Kanal" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Semua Kanal
                                    </SelectItem>
                                    <SelectItem value="email">Email</SelectItem>
                                    <SelectItem value="whatsapp">
                                        WhatsApp
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </>
                    }
                />
            </div>

            <NotificationLogDetailSheet
                log={detailLog}
                onClose={() => setDetailLog(null)}
            />
        </>
    );
}

NotificationLogsIndex.layout = {
    breadcrumbs: [{ title: 'Log Notifikasi', href: notificationsIndex() }],
};
