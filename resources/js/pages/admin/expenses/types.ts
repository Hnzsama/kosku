import type { DataTableQuery } from '@/components/kosku/data-table';
import type { DatePreset } from '@/components/kosku/date-range-filter';

export type ExpenseCategoryValue =
    | 'electricity'
    | 'water'
    | 'internet'
    | 'salary'
    | 'maintenance'
    | 'cleaning'
    | 'tax_retribution'
    | 'other';

export type ExpenseItem = {
    id: number;
    category: ExpenseCategoryValue;
    title: string;
    amount: number;
    expense_date: string;
    ticket_id: number | null;
    receipt_path: string | null;
    notes: string | null;
    recorded_by?: {
        id: number;
        name: string;
    } | null;
    ticket?: {
        id: number;
        ticket_number: string;
    } | null;
    can_modify: boolean;
};

export type ExpenseStats = {
    this_month_total: number;
    this_month_count: number;
    filtered_total: number;
};

export type ExpenseFilters = DataTableQuery & {
    category?: string;
    date_preset?: DatePreset;
    date_from?: string | null;
    date_to?: string | null;
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategoryValue, string> = {
    electricity: 'Listrik / PLN',
    water: 'Air / PDAM',
    internet: 'Internet / Wi-Fi',
    salary: 'Gaji Staff',
    maintenance: 'Perbaikan / Tukang',
    cleaning: 'Kebersihan',
    tax_retribution: 'Pajak & Retribusi',
    other: 'Lainnya',
};
