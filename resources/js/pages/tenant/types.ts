export interface TenantLeaseInfo {
    id: number;
    status: 'active' | 'booked';
    room_code: string;
    room_floor: number;
    room_type: string;
    monthly_rent: number;
    billing_day: number;
    start_date: string;
    end_date: string | null;
}

export interface TenantInvoiceItem {
    id: number;
    invoice_number: string;
    period_month: string;
    due_date: string;
    total_amount: number;
    status: 'unpaid' | 'pending_payment' | 'paid' | 'overdue';
    paid_at: string | null;
    snap_redirect_url: string | null;
    settled_payment_id: number | null;
}

export interface TenantTicketItem {
    id: number;
    ticket_number: string;
    title: string;
    description: string;
    category: string;
    priority: string;
    status: 'open' | 'in_progress' | 'resolved' | 'closed';
    room_code: string;
    resolution_notes: string | null;
    created_at: string | null;
}

export interface TenantAnnouncementItem {
    id: number;
    title: string;
    content: string;
    is_pinned: boolean;
    published_at: string | null;
}

export interface TenantPortalPermissions {
    view_invoices: boolean;
    view_tickets: boolean;
    create_ticket: boolean;
    view_announcements: boolean;
}

export interface ContactPersonInfo {
    name: string;
    phone: string;
    whatsapp_number: string;
}

export interface TenantRoomTypeItem {
    id: number;
    name: string;
    description: string | null;
    base_monthly_price: number;
    deposit_amount: number;
    facilities: string[];
    available_rooms: number;
    total_rooms: number;
}

export interface TenantRoomInventoryItem {
    id: number;
    item_name: string;
    quantity: number;
    condition: 'good' | 'fair' | 'damaged';
}

export interface TenantRoomItem {
    id: number;
    code: string;
    floor: number;
    status: 'available' | 'occupied' | 'booked' | 'maintenance';
    room_type_id: number;
    room_type_name: string;
    room_type_description: string | null;
    monthly_price: number;
    deposit_amount: number;
    facilities: string[];
    inventories: TenantRoomInventoryItem[];
    notes: string | null;
    images: { id: number; url: string }[];
}

export interface TenantVisitItem {
    id: number;
    room_code: string;
    preferred_date: string;
    preferred_time: string;
    status: 'pending' | 'approved' | 'rescheduled' | 'rejected' | 'completed';
    notes: string | null;
    admin_notes: string | null;
    rescheduled_date: string | null;
    rescheduled_time: string | null;
}
