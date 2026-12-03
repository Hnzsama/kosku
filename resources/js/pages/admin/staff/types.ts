export interface StaffUser {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    is_active: boolean;
    created_at: string;
}

export interface StaffStats {
    total: number;
    active: number;
    inactive: number;
}

export interface StaffFilters {
    search: string;
    status: 'all' | 'active' | 'inactive';
    per_page: number;
}
