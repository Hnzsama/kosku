import type { DataTableQuery } from '@/components/kosku/data-table';

export type InventorySnapshotItem = {
    id: number;
    item_name: string;
    quantity: number;
    condition: 'good' | 'fair' | 'damaged';
};

export type AvailableRoomOption = {
    id: number;
    room_type_id: number;
    code: string;
    floor: number;
    monthly_price: number | null;
    room_type: {
        id: number;
        name: string;
        base_monthly_price: number;
        deposit_amount: number;
    };
    inventories: InventorySnapshotItem[];
};

export type TenantOption = {
    id: number;
    user_id: number;
    nik: string | null;
    user: {
        id: number;
        name: string;
        phone: string | null;
        email: string;
    };
};

export type UnpaidInvoiceSummary = {
    id: number;
    invoice_number: string;
    type: string;
    total_amount: number;
    paid_amount: number;
    due_date: string;
    status: string;
};

export type LeaseItem = {
    id: number;
    room_id: number;
    tenant_id: number;
    status: 'booked' | 'active' | 'ended' | 'cancelled';
    booking_date: string | null;
    check_in_date: string | null;
    due_day: number;
    end_date: string | null;
    monthly_rent: number;
    deposit_amount: number;
    deposit_paid: number;
    deposit_refunded: number;
    deposit_deduction: number;
    deposit_notes: string | null;
    prorate_first_month: boolean;
    check_in_inventory_snapshot: InventorySnapshotItem[] | null;
    check_out_inventory_snapshot: InventorySnapshotItem[] | null;
    room: {
        id: number;
        code: string;
        floor: number;
        status: string;
        room_type: {
            id: number;
            name: string;
            base_monthly_price: number;
            deposit_amount: number;
        };
        inventories: InventorySnapshotItem[];
    };
    tenant: TenantOption;
    invoices: UnpaidInvoiceSummary[];
};

export type LeaseFilters = DataTableQuery & {
    status?: string;
};

export type LeaseStats = {
    active: number;
    booked: number;
    ended: number;
    cancelled: number;
};
