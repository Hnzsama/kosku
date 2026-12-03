import { Head, router } from '@inertiajs/react';
import {
    Check,
    LockKeyhole,
    RotateCcw,
    Save,
    ShieldAlert,
    ShieldCheck,
    UserCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import RolePermissionController from '@/actions/App/Http/Controllers/Admin/RolePermissionController';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { index as rolesIndex } from '@/routes/admin/roles';
import type {
    CrudAction,
    ModulePermissionMatrixItem,
    RoleStat,
} from './types';

interface Props {
    roleStats: RoleStat[];
    modules: ModulePermissionMatrixItem[];
    staffPermissions: string[];
    tenantPermissions: string[];
}

const DEFAULT_STAFF_PERMISSIONS = [
    'rooms.view',
    'rooms.update',
    'tenants.view',
    'tenants.create',
    'tenants.update',
    'leases.view',
    'leases.create',
    'leases.update',
    'invoices.view',
    'invoices.create',
    'invoices.update',
    'expenses.view',
    'expenses.create',
    'expenses.update',
    'expenses.delete',
    'tickets.view',
    'tickets.create',
    'tickets.update',
    'announcements.view',
    'announcements.create',
    'announcements.update',
    'announcements.delete',
    'notifications.view',
];

const DEFAULT_TENANT_PERMISSIONS = [
    'invoices.view',
    'tickets.view',
    'tickets.create',
    'announcements.view',
];

const CRUD_ITEMS: { key: CrudAction; label: string; title: string }[] = [
    { key: 'create', label: 'C', title: 'Create (Buat)' },
    { key: 'read', label: 'R', title: 'Read (Lihat)' },
    { key: 'update', label: 'U', title: 'Update (Ubah)' },
    { key: 'delete', label: 'D', title: 'Delete (Hapus)' },
];

const SCOPE_LABELS: Record<
    ModulePermissionMatrixItem['staff_scope'],
    { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }
> = {
    full: { label: 'Full CRUD', variant: 'default' },
    limited: { label: 'Terbatas', variant: 'secondary' },
    read_only: { label: 'Read-only', variant: 'outline' },
    owner_only: { label: 'Khusus Owner', variant: 'destructive' },
};

export default function RolePermissionIndex({
    roleStats,
    modules,
    staffPermissions,
    tenantPermissions,
}: Props) {
    const [scopeFilter, setScopeFilter] = useState<string>('all');
    const [draftStaff, setDraftStaff] = useState<string[]>(staffPermissions);
    const [draftTenant, setDraftTenant] = useState<string[]>(tenantPermissions);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setDraftStaff(staffPermissions);
        setDraftTenant(tenantPermissions);
    }, [staffPermissions, tenantPermissions]);

    const isDirty = useMemo(() => {
        const s1 = [...draftStaff].sort().join(',');
        const s2 = [...staffPermissions].sort().join(',');
        const t1 = [...draftTenant].sort().join(',');
        const t2 = [...tenantPermissions].sort().join(',');
        return s1 !== s2 || t1 !== t2;
    }, [draftStaff, staffPermissions, draftTenant, tenantPermissions]);

    const toggleStaffAction = (
        mod: ModulePermissionMatrixItem,
        action: CrudAction,
    ) => {
        const perm = mod.perms[action];
        if (!perm) {
            return;
        }

        setDraftStaff((prev) => {
            const next = new Set(prev);
            const currentlyOn = next.has(perm);

            if (currentlyOn) {
                next.delete(perm);
                // If Read is turned off, disable C/U/D for this module as well
                if (action === 'read') {
                    if (mod.perms.create) next.delete(mod.perms.create);
                    if (mod.perms.update) next.delete(mod.perms.update);
                    if (mod.perms.delete) next.delete(mod.perms.delete);
                }
            } else {
                next.add(perm);
                // If C/U/D is turned on, automatically enable Read
                if (action !== 'read' && mod.perms.read) {
                    next.add(mod.perms.read);
                }
            }

            return Array.from(next);
        });
    };

    const toggleTenantAction = (
        mod: ModulePermissionMatrixItem,
        action: CrudAction,
    ) => {
        const perm = mod.tenant_editable[action];
        if (!perm) {
            return;
        }

        setDraftTenant((prev) => {
            const next = new Set(prev);
            if (next.has(perm)) {
                next.delete(perm);
                if (action === 'read' && mod.tenant_editable.create) {
                    next.delete(mod.tenant_editable.create);
                }
            } else {
                next.add(perm);
                if (action === 'create' && mod.tenant_editable.read) {
                    next.add(mod.tenant_editable.read);
                }
            }
            return Array.from(next);
        });
    };

    const handleResetDefault = () => {
        setDraftStaff(DEFAULT_STAFF_PERMISSIONS);
        setDraftTenant(DEFAULT_TENANT_PERMISSIONS);
    };

    const handleSave = () => {
        setSaving(true);
        router.put(
            RolePermissionController.update.url(),
            {
                staff_permissions: draftStaff,
                tenant_permissions: draftTenant,
            },
            {
                preserveScroll: true,
                onFinish: () => setSaving(false),
            },
        );
    };

    const getStaffScope = (mod: ModulePermissionMatrixItem) => {
        const c = mod.perms.create ? draftStaff.includes(mod.perms.create) : false;
        const r = mod.perms.read ? draftStaff.includes(mod.perms.read) : false;
        const u = mod.perms.update ? draftStaff.includes(mod.perms.update) : false;
        const d = mod.perms.delete ? draftStaff.includes(mod.perms.delete) : false;

        if (!r) return 'owner_only' as const;
        if (c && r && u && d) return 'full' as const;
        if (!c && !u && !d) return 'read_only' as const;
        return 'limited' as const;
    };

    const filteredModules = useMemo(() => {
        if (scopeFilter === 'all') {
            return modules;
        }
        return modules.filter((m) => getStaffScope(m) === scopeFilter);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [modules, scopeFilter, draftStaff]);

    const getRoleIcon = (role: RoleStat['role']) => {
        if (role === 'owner') {
            return <ShieldCheck className="size-4 text-primary" />;
        }
        if (role === 'staff') {
            return <UserCheck className="size-4 text-emerald-500" />;
        }
        return <ShieldAlert className="size-4 text-amber-500" />;
    };

    return (
        <>
            <Head title="Batasan Role & Hak Akses" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
                            <LockKeyhole className="size-6 text-primary" />
                            Batasan CRUD Tiap Role
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Klik tombol C / R / U / D untuk mengatur hak akses Staff dan Penghuni. Jika izin Read (R) dimatikan, menu otomatis tersembunyi dari sidebar.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleResetDefault}
                            disabled={saving}
                        >
                            <RotateCcw data-icon="inline-start" />
                            Reset Default
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            onClick={handleSave}
                            disabled={saving || !isDirty}
                        >
                            {saving ? (
                                <Spinner data-icon="inline-start" />
                            ) : (
                                <Save data-icon="inline-start" />
                            )}
                            Simpan Perubahan
                        </Button>
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                    {roleStats.map((stat) => (
                        <Card key={stat.role}>
                            <CardHeader className="pb-2">
                                <div className="flex items-center justify-between gap-2">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        {getRoleIcon(stat.role)}
                                        {stat.label}
                                    </CardTitle>
                                    <Badge variant="secondary" className="tabular-nums">
                                        {stat.users_count} akun
                                    </Badge>
                                </div>
                                <CardDescription>{stat.description}</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                    <Check className="size-3.5 text-emerald-500" />
                                    <span>
                                        {stat.role === 'staff'
                                            ? draftStaff.length
                                            : stat.role === 'tenant'
                                              ? draftTenant.length
                                              : stat.permissions_count}{' '}
                                        permission aktif
                                    </span>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <Card>
                    <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <CardTitle className="text-base">
                                Matriks Hak Akses per Modul Menu
                            </CardTitle>
                            <CardDescription>
                                <span className="font-semibold">C</span> = Buat,{' '}
                                <span className="font-semibold">R</span> = Lihat (Menu),{' '}
                                <span className="font-semibold">U</span> = Ubah,{' '}
                                <span className="font-semibold">D</span> = Hapus.
                            </CardDescription>
                        </div>

                        <div className="flex flex-wrap items-center gap-1 rounded-lg border bg-muted/40 p-1">
                            {[
                                { value: 'all', label: 'Semua' },
                                { value: 'full', label: 'Full CRUD Staff' },
                                { value: 'limited', label: 'Staff Terbatas' },
                                { value: 'read_only', label: 'Read-only Staff' },
                                { value: 'owner_only', label: 'Khusus Owner' },
                            ].map((tab) => (
                                <button
                                    key={tab.value}
                                    type="button"
                                    onClick={() => setScopeFilter(tab.value)}
                                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                                        scopeFilter === tab.value
                                            ? 'bg-background text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto rounded-lg border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Modul / Menu</TableHead>
                                        <TableHead>Akses Staff</TableHead>
                                        <TableHead>Owner (Terkunci)</TableHead>
                                        <TableHead>Staff (Klik Ubah)</TableHead>
                                        <TableHead>Penghuni (Klik Ubah)</TableHead>
                                        <TableHead>Catatan</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredModules.map((mod) => {
                                        const scope = SCOPE_LABELS[getStaffScope(mod)];
                                        const hasTenantOptions =
                                            Object.keys(mod.tenant_editable).length > 0;

                                        return (
                                            <TableRow key={mod.key}>
                                                <TableCell>
                                                    <p className="font-medium text-foreground">
                                                        {mod.name}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {mod.group}
                                                    </p>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant={scope.variant}>
                                                        {scope.label}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-1">
                                                        {CRUD_ITEMS.map((item) => {
                                                            const supported =
                                                                mod.perms[item.key] !== null;
                                                            return (
                                                                <span
                                                                    key={item.key}
                                                                    className={`inline-flex size-7 items-center justify-center rounded text-[11px] font-semibold ${
                                                                        supported
                                                                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                                                            : 'bg-muted/40 text-muted-foreground/40'
                                                                    }`}
                                                                >
                                                                    {supported
                                                                        ? item.label
                                                                        : '-'}
                                                                </span>
                                                            );
                                                        })}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-1">
                                                        {CRUD_ITEMS.map((item) => {
                                                            const perm = mod.perms[item.key];
                                                            if (!perm) {
                                                                return (
                                                                    <span
                                                                        key={item.key}
                                                                        className="inline-flex size-7 items-center justify-center rounded bg-muted/30 text-[11px] text-muted-foreground/40"
                                                                    >
                                                                        -
                                                                    </span>
                                                                );
                                                            }
                                                            const active =
                                                                draftStaff.includes(perm);
                                                            return (
                                                                <button
                                                                    key={item.key}
                                                                    type="button"
                                                                    title={`${item.title}: ${active ? 'Aktif' : 'Nonaktif'}`}
                                                                    onClick={() =>
                                                                        toggleStaffAction(
                                                                            mod,
                                                                            item.key,
                                                                        )
                                                                    }
                                                                    className={`inline-flex size-7 items-center justify-center rounded border text-[11px] font-semibold transition-colors ${
                                                                        active
                                                                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
                                                                            : 'border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                                                                    }`}
                                                                >
                                                                    {item.label}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    {!hasTenantOptions ? (
                                                        <span className="text-xs text-muted-foreground">
                                                            -
                                                        </span>
                                                    ) : (
                                                        <div className="flex items-center gap-1">
                                                            {CRUD_ITEMS.map((item) => {
                                                                const perm =
                                                                    mod.tenant_editable[
                                                                        item.key
                                                                    ];
                                                                if (!perm) {
                                                                    return (
                                                                        <span
                                                                            key={item.key}
                                                                            className="inline-flex size-7 items-center justify-center rounded bg-muted/30 text-[11px] text-muted-foreground/40"
                                                                        >
                                                                            -
                                                                        </span>
                                                                    );
                                                                }
                                                                const active =
                                                                    draftTenant.includes(
                                                                        perm,
                                                                    );
                                                                return (
                                                                    <button
                                                                        key={item.key}
                                                                        type="button"
                                                                        title={`${item.title}: ${active ? 'Aktif' : 'Nonaktif'}`}
                                                                        onClick={() =>
                                                                            toggleTenantAction(
                                                                                mod,
                                                                                item.key,
                                                                            )
                                                                        }
                                                                        className={`inline-flex size-7 items-center justify-center rounded border text-[11px] font-semibold transition-colors ${
                                                                            active
                                                                                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
                                                                                : 'border-border bg-muted/50 text-muted-foreground hover:bg-muted'
                                                                        }`}
                                                                    >
                                                                        {item.label}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </TableCell>
                                                <TableCell className="max-w-xs text-xs text-muted-foreground">
                                                    {mod.note}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

RolePermissionIndex.layout = {
    breadcrumbs: [{ title: 'Batasan Role', href: rolesIndex() }],
};
