import type { DatePreset } from '@/components/kosku/date-range-filter';

export interface CashFlowEntry {
    entry_id: number;
    entry_type: 'income' | 'expense';
    entry_date: string;
    reference: string;
    description: string;
    category_or_method: string;
    amount: number;
}

export interface CashFlowStats {
    total_income: number;
    income_count: number;
    total_expense: number;
    expense_count: number;
    net_cash_flow: number;
}

export interface MonthlyCashFlow {
    month: string;
    label: string;
    income: number;
    expense: number;
    net: number;
}

export interface ExpenseCategorySummary {
    category: string;
    total: number;
    count: number;
}

export interface CashFlowFilters {
    search: string;
    type: 'all' | 'income' | 'expense';
    date_preset: DatePreset;
    date_from: string;
    date_to: string;
    direction: 'asc' | 'desc';
    per_page: number;
}

export const CATEGORY_OR_METHOD_LABELS: Record<string, string> = {
    // Payment methods
    cash: 'Tunai',
    bank_transfer: 'Transfer Bank',
    qris: 'QRIS',
    virtual_account: 'Virtual Account',
    ewallet: 'E-Wallet',
    midtrans_snap: 'Midtrans Snap',
    // Expense categories
    electricity: 'Listrik / PLN',
    water: 'Air / PDAM',
    internet: 'Internet / WiFi',
    maintenance: 'Perawatan & Perbaikan',
    cleaning: 'Kebersihan',
    security: 'Keamanan',
    staff_salary: 'Gaji Staff',
    tax_retribution: 'Pajak & Retribusi',
    other: 'Lainnya',
};
