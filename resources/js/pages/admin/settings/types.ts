export interface KosSettingsData {
    kos_name: string;
    kos_address: string;
    kos_phone: string;
    kos_cp_name: string;
    kos_cp_phone: string;
    late_fee_enabled: boolean;
    late_fee_type: 'fixed_per_day' | 'fixed_once' | 'percent';
    late_fee_amount: number;
    late_fee_grace_days: number;
    template_reminder_h_minus_3: string;
    template_reminder_due_date: string;
    template_reminder_h_plus_3: string;
}

export const TEMPLATE_PLACEHOLDERS = [
    '{tenant_name}',
    '{room_code}',
    '{kos_name}',
    '{period_month}',
    '{total_amount}',
    '{invoice_number}',
    '{due_date}',
    '{payment_url}',
];
