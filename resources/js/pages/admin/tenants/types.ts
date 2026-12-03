import type { DataTableQuery } from '@/components/kosku/data-table';

export type TenantLease = {
    id: number;
    status: 'booked' | 'active' | 'ended' | 'cancelled';
    room?: {
        id: number;
        code: string;
        floor: number;
    };
};

export type TenantItem = {
    id: number;
    user_id: number;
    nik: string | null;
    emergency_contact_name: string | null;
    emergency_contact_phone: string | null;
    occupation: string | null;
    id_card_path: string | null;
    notes: string | null;
    user: {
        id: number;
        name: string;
        email: string;
        phone: string | null;
        is_active: boolean;
    };
    leases: TenantLease[];
};

export type TenantFilters = DataTableQuery & {
    lease_filter?: string;
    occupation?: string;
};

export const OCCUPATION_OPTIONS = [
    'Karyawan',
    'Mahasiswa',
    'Wiraswasta',
    'Freelancer',
    'Lainnya',
];
