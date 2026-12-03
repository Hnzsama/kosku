import type { DataTableQuery } from '@/components/kosku/data-table';
import type { DatePreset } from '@/components/kosku/date-range-filter';

export type NotificationLogItem = {
    id: number;
    invoice_id: number | null;
    tenant_id: number;
    channel: 'email' | 'whatsapp';
    template_key: string;
    recipient: string;
    payload: {
        subject?: string;
        body?: string;
    } | null;
    status: 'queued' | 'sent' | 'failed';
    attempts: number;
    provider: string;
    provider_message_id: string | null;
    error_message: string | null;
    sent_at: string | null;
    created_at: string;
    tenant?: {
        id: number;
        user?: {
            id: number;
            name: string;
        };
    };
    invoice?: {
        id: number;
        invoice_number: string;
    } | null;
};

export type NotificationLogStats = {
    total: number;
    sent: number;
    queued: number;
    failed: number;
};

export type NotificationLogFilters = DataTableQuery & {
    channel?: string;
    status?: string;
    date_preset?: DatePreset;
    date_from?: string | null;
    date_to?: string | null;
};

export const TEMPLATE_KEY_LABELS: Record<string, string> = {
    reminder_h_minus_3: 'Pengingat H-3',
    reminder_due_date: 'Pengingat Hari H',
    reminder_h_plus_3: 'Pengingat H+3',
    payment_success: 'Pembayaran Lunas',
    announcement: 'Pengumuman',
};

export const NOTIFICATION_STATUS_STYLE: Record<
    NotificationLogItem['status'],
    { label: string; className: string; dot: string }
> = {
    queued: {
        label: 'Antrean',
        className:
            'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400',
        dot: 'bg-amber-500',
    },
    sent: {
        label: 'Terkirim',
        className:
            'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
        dot: 'bg-emerald-500',
    },
    failed: {
        label: 'Gagal',
        className:
            'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400',
        dot: 'bg-rose-500',
    },
};
