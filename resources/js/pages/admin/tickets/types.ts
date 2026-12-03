import type { DataTableQuery } from '@/components/kosku/data-table';

export type TicketCategoryValue =
    | 'plumbing'
    | 'electrical'
    | 'ac'
    | 'furniture'
    | 'cleanliness'
    | 'security'
    | 'other';

export type TicketPriorityValue = 'low' | 'medium' | 'high' | 'urgent';

export type TicketStatusValue = 'open' | 'in_progress' | 'resolved' | 'closed';

export type TicketExpenseSummary = {
    id: number;
    ticket_id: number;
    title: string;
    amount: number;
    expense_date: string;
};

export type TicketItem = {
    id: number;
    ticket_number: string;
    room_id: number;
    tenant_id: number;
    assigned_to: number | null;
    category: TicketCategoryValue;
    priority: TicketPriorityValue;
    title: string;
    description: string;
    attachment_paths: string[] | null;
    status: TicketStatusValue;
    resolution_notes: string | null;
    resolved_at: string | null;
    created_at: string;
    room: {
        id: number;
        code: string;
        floor: number;
    };
    tenant: {
        id: number;
        user: {
            id: number;
            name: string;
            phone: string | null;
        };
    };
    assigned_to_user?: {
        id: number;
        name: string;
    } | null;
    assignedTo?: {
        id: number;
        name: string;
    } | null;
    expenses: TicketExpenseSummary[];
};

export type ActiveLeaseOption = {
    id: number;
    room: {
        id: number;
        code: string;
    };
    tenant: {
        id: number;
        user: {
            id: number;
            name: string;
        };
    };
};

export type StaffOption = {
    id: number;
    name: string;
    role: string;
};

export type TicketStats = {
    open: number;
    in_progress: number;
    resolved: number;
    closed: number;
};

export type TicketFilters = DataTableQuery & {
    status?: string;
    priority?: string;
    category?: string;
};

export const TICKET_CATEGORY_LABELS: Record<TicketCategoryValue, string> = {
    plumbing: 'Air / Pipa',
    electrical: 'Listrik',
    ac: 'AC',
    furniture: 'Furnitur',
    cleanliness: 'Kebersihan',
    security: 'Keamanan / Kunci',
    other: 'Lainnya',
};

export const TICKET_PRIORITY_LABELS: Record<
    TicketPriorityValue,
    { label: string; className: string }
> = {
    low: {
        label: 'Rendah',
        className: 'border-border bg-muted/60 text-muted-foreground',
    },
    medium: {
        label: 'Sedang',
        className:
            'border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-400',
    },
    high: {
        label: 'Tinggi',
        className:
            'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    },
    urgent: {
        label: 'Darurat',
        className:
            'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400',
    },
};
