import type { DataTableQuery } from '@/components/kosku/data-table';
import type { DatePreset } from '@/components/kosku/date-range-filter';

export type PaymentRecord = {
    id: number;
    invoice_id: number;
    order_id: string;
    method: 'midtrans' | 'cash' | 'bank_transfer';
    amount: number;
    status: 'pending' | 'settlement' | 'failed' | 'expired' | 'cancelled';
    midtrans_payment_type: string | null;
    paid_at: string | null;
    notes: string | null;
    recorded_by?: {
        id: number;
        name: string;
    } | null;
};

export type InvoiceItem = {
    id: number;
    invoice_number: string;
    lease_id: number;
    tenant_id: number;
    type:
        | 'booking_dp'
        | 'monthly_rent'
        | 'prorate_rent'
        | 'deposit'
        | 'penalty'
        | 'other';
    period_month: string | null;
    amount: number;
    late_fee_amount: number;
    total_amount: number;
    paid_amount: number;
    due_date: string;
    status: 'unpaid' | 'pending_payment' | 'paid' | 'overdue' | 'cancelled';
    notes: string | null;
    paid_at: string | null;
    lease: {
        id: number;
        status: string;
        room: {
            id: number;
            code: string;
            floor: number;
        };
    };
    tenant: {
        id: number;
        user: {
            id: number;
            name: string;
            phone: string | null;
            email: string;
        };
    };
    payments: PaymentRecord[];
};

export type ActiveLeaseOption = {
    id: number;
    status: string;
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

export type InvoiceStats = {
    unpaid_total: number;
    overdue_total: number;
    paid_this_month: number;
};

export type InvoiceFilters = DataTableQuery & {
    status?: string;
    type?: string;
    date_preset?: DatePreset;
    date_from?: string | null;
    date_to?: string | null;
};

export const INVOICE_TYPE_LABELS: Record<InvoiceItem['type'], string> = {
    booking_dp: 'DP Booking',
    monthly_rent: 'Sewa Bulanan',
    prorate_rent: 'Sewa Prorata',
    deposit: 'Deposit',
    penalty: 'Denda',
    other: 'Lainnya',
};
