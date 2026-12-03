export interface RoleStat {
    role: 'owner' | 'staff' | 'tenant';
    label: string;
    description: string;
    users_count: number;
    permissions_count: number;
}

export type CrudAction = 'create' | 'read' | 'update' | 'delete';

export interface ModulePermissionKeys {
    create: string | null;
    read: string | null;
    update: string | null;
    delete: string | null;
}

export interface ModulePermissionMatrixItem {
    key: string;
    group: string;
    name: string;
    note: string;
    staff_scope: 'full' | 'limited' | 'read_only' | 'owner_only';
    perms: ModulePermissionKeys;
    tenant_editable: Partial<Record<CrudAction, string>>;
    owner: Record<CrudAction, boolean>;
    staff: Record<CrudAction, boolean>;
    tenant: Record<CrudAction, boolean>;
}
