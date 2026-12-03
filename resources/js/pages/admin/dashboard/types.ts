export interface OccupancySummary {
    total_rooms: number;
    occupied_rooms: number;
    available_rooms: number;
    booked_rooms: number;
    maintenance_rooms: number;
    occupancy_rate: number;
    active_leases: number;
    upcoming_bookings: number;
}

export interface FinanceSummary {
    month_label: string;
    income_this_month: number;
    expense_this_month: number;
    net_this_month: number;
    unpaid_invoices_count: number;
    unpaid_invoices_amount: number;
    overdue_invoices_count: number;
    overdue_invoices_amount: number;
}

export interface OperationsSummary {
    open_tickets_count: number;
    in_progress_tickets_count: number;
    failed_notifications_count: number;
    active_announcements_count: number;
}

export interface CashFlowTrendPoint {
    month: string;
    label: string;
    income: number;
    expense: number;
}

export interface InvoiceBreakdownItem {
    status: 'paid' | 'unpaid' | 'overdue';
    label: string;
    count: number;
    amount: number;
}

export interface RoomTypeOccupancyItem {
    name: string;
    occupied: number;
    available: number;
    total: number;
}

export interface DashboardInvoiceItem {
    id: number;
    invoice_number: string;
    tenant_name: string;
    room_code: string;
    due_date: string;
    total_amount: number;
    status: string;
}

export interface DashboardPaymentItem {
    id: number;
    invoice_number: string;
    tenant_name: string;
    room_code: string;
    method: string;
    amount: number;
    paid_at: string | null;
}

export interface DashboardTicketItem {
    id: number;
    ticket_number: string;
    title: string;
    room_code: string;
    tenant_name: string;
    priority: string;
    status: string;
    created_at: string | null;
}

export interface DashboardAnnouncementItem {
    id: number;
    title: string;
    is_pinned: boolean;
    published_at: string | null;
}
