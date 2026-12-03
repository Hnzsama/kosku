import type { DataTableQuery } from '@/components/kosku/data-table';

export type RoomTypeOption = {
    id: number;
    name: string;
    base_monthly_price: number;
};

export type InventoryItem = {
    id: number;
    room_id: number;
    item_name: string;
    quantity: number;
    condition: 'good' | 'fair' | 'damaged';
    notes: string | null;
};

export type ActiveLease = {
    id: number;
    status: string;
    tenant?: {
        id: number;
        user?: {
            id: number;
            name: string;
            phone: string | null;
        };
    };
};

export type RoomImageItem = {
    id: number;
    room_id: number;
    path: string;
    sort_order: number;
    url: string;
};

export type RoomItem = {
    id: number;
    room_type_id: number;
    code: string;
    floor: number;
    monthly_price: number | null;
    status: 'available' | 'occupied' | 'booked' | 'maintenance';
    notes: string | null;
    room_type: RoomTypeOption;
    inventories: InventoryItem[];
    images: RoomImageItem[];
    leases: ActiveLease[];
};

export type RoomFilters = DataTableQuery & {
    status?: string;
    floor?: string;
    room_type_id?: string;
};

export type RoomStats = {
    total: number;
    available: number;
    occupied: number;
    booked: number;
    maintenance: number;
};

export const CONDITION_LABELS: Record<InventoryItem['condition'], string> = {
    good: 'Baik',
    fair: 'Cukup',
    damaged: 'Rusak',
};

export function getEffectiveRoomPrice(room: RoomItem): number {
    return room.monthly_price ?? room.room_type.base_monthly_price;
}

export function getActiveTenantName(room: RoomItem): string | null {
    return room.leases[0]?.tenant?.user?.name ?? null;
}
