import type { DataTableQuery } from '@/components/kosku/data-table';

export type RoomTypeItem = {
    id: number;
    name: string;
    description: string | null;
    base_monthly_price: number;
    deposit_amount: number;
    facilities: string[] | null;
    rooms_count: number;
};

export type RoomTypeFilters = DataTableQuery & {
    room_filter?: string;
};

export const SUGGESTED_FACILITIES = [
    'AC',
    'Wi-Fi',
    'Kamar Mandi Dalam',
    'Kasur Queen',
    'Kasur Single',
    'Lemari',
    'Meja Belajar',
    'Water Heater',
];
