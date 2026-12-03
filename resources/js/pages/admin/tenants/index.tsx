import { Head, router, usePage } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import TenantController from '@/actions/App/Http/Controllers/Admin/TenantController';
import { ConfirmDialog } from '@/components/kosku/confirm-dialog';
import type { PaginatedData } from '@/components/kosku/data-table';
import { DataTable } from '@/components/kosku/data-table';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { index as tenantsIndex } from '@/routes/admin/tenants';
import type { Auth } from '@/types';
import { getTenantColumns } from './components/tenant-columns';
import { TenantDetailSheet } from './components/tenant-detail-sheet';
import { TenantFormSheet } from './components/tenant-form-sheet';
import type { TenantFilters, TenantItem } from './types';
import { OCCUPATION_OPTIONS } from './types';

export default function TenantsIndex({
    tenants,
    filters,
}: {
    tenants: PaginatedData<TenantItem>;
    filters: TenantFilters;
}) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const isOwner = auth.user.role === 'owner';

    const [formOpen, setFormOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<TenantItem | null>(null);
    const [detailItem, setDetailItem] = useState<TenantItem | null>(null);
    const [deletingItem, setDeletingItem] = useState<TenantItem | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleQueryChange = (nextQuery: TenantFilters) => {
        router.get(
            tenantsIndex().url,
            {
                search: nextQuery.search,
                lease_filter:
                    nextQuery.lease_filter && nextQuery.lease_filter !== 'all'
                        ? nextQuery.lease_filter
                        : undefined,
                occupation:
                    nextQuery.occupation && nextQuery.occupation !== 'all'
                        ? nextQuery.occupation
                        : undefined,
                sort: nextQuery.sort,
                direction: nextQuery.direction,
                per_page: nextQuery.per_page,
                page: nextQuery.page,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleDelete = () => {
        if (!deletingItem) {
            return;
        }

        setIsDeleting(true);
        router.delete(TenantController.destroy(deletingItem.id).url, {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
                setDeletingItem(null);
            },
        });
    };

    const columns = getTenantColumns({
        isOwner,
        onViewDetail: (item) => setDetailItem(item),
        onEdit: (item) => {
            setEditingItem(item);
            setFormOpen(true);
        },
        onDelete: (item) => setDeletingItem(item),
    });

    return (
        <>
            <Head title="Direktori Penghuni" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight">
                            Direktori Penghuni
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Kelola profil penghuni kos, kontak darurat, dan
                            dokumen identitas KTP.
                        </p>
                    </div>
                    <Button
                        type="button"
                        onClick={() => {
                            setEditingItem(null);
                            setFormOpen(true);
                        }}
                    >
                        <Plus className="mr-2 size-4" />
                        Tambah Penghuni
                    </Button>
                </div>

                <DataTable
                    columns={columns}
                    paginated={tenants}
                    query={filters}
                    searchPlaceholder="Cari nama, email, HP, atau NIK..."
                    emptyTitle="Belum ada data penghuni"
                    emptyDescription="Tambahkan penghuni baru sebelum membuat kontrak sewa atau check-in."
                    onQueryChange={(next) =>
                        handleQueryChange({
                            ...next,
                            lease_filter: filters.lease_filter,
                            occupation: filters.occupation,
                        })
                    }
                    filtersSlot={
                        <>
                            <Select
                                value={filters.lease_filter ?? 'all'}
                                onValueChange={(value) =>
                                    handleQueryChange({
                                        ...filters,
                                        lease_filter: value,
                                        page: 1,
                                    })
                                }
                            >
                                <SelectTrigger className="w-[165px]">
                                    <SelectValue placeholder="Status Hunian" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Semua Penghuni
                                    </SelectItem>
                                    <SelectItem value="active">
                                        Menghuni Aktif
                                    </SelectItem>
                                    <SelectItem value="booked">
                                        Booking / DP
                                    </SelectItem>
                                    <SelectItem value="inactive">
                                        Belum / Eks-Penghuni
                                    </SelectItem>
                                </SelectContent>
                            </Select>

                            <Select
                                value={filters.occupation ?? 'all'}
                                onValueChange={(value) =>
                                    handleQueryChange({
                                        ...filters,
                                        occupation: value,
                                        page: 1,
                                    })
                                }
                            >
                                <SelectTrigger className="w-[150px]">
                                    <SelectValue placeholder="Pekerjaan" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Semua Pekerjaan
                                    </SelectItem>
                                    {OCCUPATION_OPTIONS.map((job) => (
                                        <SelectItem key={job} value={job}>
                                            {job}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </>
                    }
                />
            </div>

            <TenantFormSheet
                open={formOpen}
                onOpenChange={setFormOpen}
                editingItem={editingItem}
            />

            <TenantDetailSheet
                tenant={detailItem}
                onClose={() => setDetailItem(null)}
            />

            <ConfirmDialog
                open={deletingItem !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeletingItem(null);
                    }
                }}
                title="Hapus Data Penghuni?"
                description={`Data "${deletingItem?.user.name ?? ''}" beserta akunnya akan dihapus permanen. Penghuni yang memiliki riwayat kontrak atau tagihan tidak dapat dihapus.`}
                confirmLabel="Hapus Penghuni"
                processing={isDeleting}
                onConfirm={handleDelete}
            />
        </>
    );
}

TenantsIndex.layout = {
    breadcrumbs: [{ title: 'Penghuni', href: tenantsIndex() }],
};
