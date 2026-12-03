import { cn } from '@/lib/utils';

type StatusDomain = 'room' | 'lease' | 'invoice' | 'payment' | 'ticket';

type StatusConfig = {
    label: string;
    className: string;
    dotClassName: string;
};

const STATUS_MAP: Record<StatusDomain, Record<string, StatusConfig>> = {
    room: {
        available: {
            label: 'Kosong',
            className:
                'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
            dotClassName: 'bg-emerald-500',
        },
        occupied: {
            label: 'Terisi',
            className:
                'border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-400',
            dotClassName: 'bg-sky-500',
        },
        booked: {
            label: 'Booked / DP',
            className:
                'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400',
            dotClassName: 'bg-amber-500',
        },
        maintenance: {
            label: 'Maintenance',
            className:
                'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400',
            dotClassName: 'bg-rose-500',
        },
    },
    lease: {
        booked: {
            label: 'Booked',
            className:
                'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400',
            dotClassName: 'bg-amber-500',
        },
        active: {
            label: 'Aktif',
            className:
                'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
            dotClassName: 'bg-emerald-500',
        },
        ended: {
            label: 'Selesai',
            className:
                'border-border bg-muted/60 text-muted-foreground',
            dotClassName: 'bg-muted-foreground',
        },
        cancelled: {
            label: 'Dibatalkan',
            className:
                'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400',
            dotClassName: 'bg-rose-500',
        },
    },
    invoice: {
        unpaid: {
            label: 'Belum Bayar',
            className:
                'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400',
            dotClassName: 'bg-amber-500',
        },
        pending_payment: {
            label: 'Menunggu Verifikasi',
            className:
                'border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-400',
            dotClassName: 'bg-sky-500',
        },
        paid: {
            label: 'Lunas',
            className:
                'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
            dotClassName: 'bg-emerald-500',
        },
        overdue: {
            label: 'Jatuh Tempo',
            className:
                'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400',
            dotClassName: 'bg-rose-500',
        },
        cancelled: {
            label: 'Dibatalkan',
            className:
                'border-border bg-muted/60 text-muted-foreground',
            dotClassName: 'bg-muted-foreground',
        },
    },
    payment: {
        pending: {
            label: 'Menunggu',
            className:
                'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400',
            dotClassName: 'bg-amber-500',
        },
        settlement: {
            label: 'Berhasil',
            className:
                'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
            dotClassName: 'bg-emerald-500',
        },
        failed: {
            label: 'Gagal',
            className:
                'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400',
            dotClassName: 'bg-rose-500',
        },
        expired: {
            label: 'Kedaluwarsa',
            className:
                'border-border bg-muted/60 text-muted-foreground',
            dotClassName: 'bg-muted-foreground',
        },
        cancelled: {
            label: 'Dibatalkan',
            className:
                'border-border bg-muted/60 text-muted-foreground',
            dotClassName: 'bg-muted-foreground',
        },
    },
    ticket: {
        open: {
            label: 'Terbuka',
            className:
                'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400',
            dotClassName: 'bg-amber-500',
        },
        in_progress: {
            label: 'Diproses',
            className:
                'border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-400',
            dotClassName: 'bg-sky-500',
        },
        resolved: {
            label: 'Selesai',
            className:
                'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
            dotClassName: 'bg-emerald-500',
        },
        closed: {
            label: 'Ditutup',
            className:
                'border-border bg-muted/60 text-muted-foreground',
            dotClassName: 'bg-muted-foreground',
        },
    },
};

export function StatusBadge({
    domain,
    status,
    className,
}: {
    domain: StatusDomain;
    status: string;
    className?: string;
}) {
    const config = STATUS_MAP[domain]?.[status] ?? {
        label: status,
        className: 'border-border bg-muted/60 text-muted-foreground',
        dotClassName: 'bg-muted-foreground',
    };

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
                config.className,
                className,
            )}
        >
            <span className={cn('size-1.5 rounded-full', config.dotClassName)} />
            {config.label}
        </span>
    );
}
