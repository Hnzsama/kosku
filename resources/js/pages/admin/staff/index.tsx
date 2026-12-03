import { Head, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import StaffController from '@/actions/App/Http/Controllers/Admin/StaffController';
import { ConfirmDialog } from '@/components/kosku/confirm-dialog';
import {
    DataTable,
    type DataTableQuery,
    type PaginatedData,
} from '@/components/kosku/data-table';
import { Button } from '@/components/ui/button';
import { index as staffIndex } from '@/routes/admin/staff';
import { getStaffColumns } from './components/staff-columns';
import { StaffFormSheet } from './components/staff-form-sheet';
import type { StaffFilters, StaffStats, StaffUser } from './types';

interface Props {
    staffList: PaginatedData<StaffUser>;
    stats: StaffStats;
    filters: StaffFilters;
}

export default function StaffIndex({ staffList, stats, filters }: Props) {
    const [sheetOpen, setSheetOpen] = useState(false);
    const [editingStaff, setEditingStaff] = useState<StaffUser | null>(null);
    const [deletingStaff, setDeletingStaff] = useState<StaffUser | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const navigateWithFilters = (
        overrides: DataTableQuery & { status?: string },
    ) => {
        const nextQuery = {
            search: overrides.search ?? filters.search,
            status: overrides.status ?? filters.status,
            per_page: overrides.per_page ?? filters.per_page,
            page: overrides.page ?? 1,
        };

        const cleaned: Record<string, string | number> = {};
        if (nextQuery.search !== '') {
            cleaned.search = nextQuery.search;
        }
        if (nextQuery.status !== 'all') {
            cleaned.status = nextQuery.status;
        }
        if (nextQuery.per_page !== 10) {
            cleaned.per_page = nextQuery.per_page;
        }
        if (nextQuery.page > 1) {
            cleaned.page = nextQuery.page;
        }

        router.get(StaffController.index.url({ query: cleaned }), {}, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleToggleActive = (staff: StaffUser) => {
        router.post(
            StaffController.toggleActive.url(staff.id),
            {},
            { preserveScroll: true },
        );
    };

    const handleConfirmDelete = () => {
        if (!deletingStaff) {
            return;
        }
        setIsDeleting(true);
        router.delete(StaffController.destroy.url(deletingStaff.id), {
            preserveScroll: true,
            onFinish: () => {
                setIsDeleting(false);
                setDeletingStaff(null);
            },
        });
    };

    const columns = useMemo(
        () =>
            getStaffColumns({
                onEdit: (staff) => {
                    setEditingStaff(staff);
                    setSheetOpen(true);
                },
                onToggleActive: handleToggleActive,
                onDelete: (staff) => setDeletingStaff(staff),
            }),
        [],
    );

    return (
        <>
            <Head title="Manajemen Staff" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Manajemen Penjaga Kos (Staff)
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Kelola akun staff operasional kos, status aktif, dan akses login.
                        </p>
                    </div>
                    <Button
                        onClick={() => {
                            setEditingStaff(null);
                            setSheetOpen(true);
                        }}
                    >
                        <Plus className="mr-1.5 h-4 w-4" />
                        Tambah Staff
                    </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {[
                        { key: 'all', label: 'Semua Staff', count: stats.total },
                        { key: 'active', label: 'Aktif', count: stats.active },
                        { key: 'inactive', label: 'Nonaktif', count: stats.inactive },
                    ].map((pill) => (
                        <button
                            key={pill.key}
                            type="button"
                            onClick={() =>
                                navigateWithFilters({ status: pill.key, page: 1 })
                            }
                            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                filters.status === pill.key
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                            }`}
                        >
                            <span>{pill.label}</span>
                            <span
                                className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                                    filters.status === pill.key
                                        ? 'bg-primary-foreground/20 text-primary-foreground'
                                        : 'bg-muted text-foreground'
                                }`}
                            >
                                {pill.count}
                            </span>
                        </button>
                    ))}
                </div>

                <DataTable
                    columns={columns}
                    paginated={staffList}
                    query={filters}
                    searchPlaceholder="Cari nama, email, atau nomor HP staff..."
                    onQueryChange={(next) =>
                        navigateWithFilters({
                            ...next,
                            status: filters.status,
                        })
                    }
                    emptyTitle="Belum ada akun staff"
                    emptyDescription="Tambahkan akun penjaga kos untuk membantu operasional harian."
                />

                <StaffFormSheet
                    open={sheetOpen}
                    onOpenChange={setSheetOpen}
                    staff={editingStaff}
                />

                <ConfirmDialog
                    open={deletingStaff !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setDeletingStaff(null);
                        }
                    }}
                    title="Hapus Akun Staff?"
                    description={`Akun "${deletingStaff?.name ?? ''}" akan dihapus permanen. Jika staff sudah pernah mencatat transaksi, gunakan nonaktifkan akun.`}
                    confirmLabel="Ya, Hapus"
                    variant="destructive"
                    processing={isDeleting}
                    onConfirm={handleConfirmDelete}
                />
            </div>
        </>
    );
}

StaffIndex.layout = {
    breadcrumbs: [{ title: 'Manajemen Staff', href: staffIndex() }],
};
