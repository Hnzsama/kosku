import { Head, router, useForm } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { CalendarClock, CheckCircle2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import RoomVisitController from '@/actions/App/Http/Controllers/Admin/RoomVisitController';
import InputError from '@/components/input-error';
import {
    DataTable,
    type DataTableQuery,
    type PaginatedData,
} from '@/components/kosku/data-table';
import { DatePicker } from '@/components/kosku/date-picker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { index as visitsIndex } from '@/routes/admin/visits';

interface VisitRow {
    id: number;
    preferred_date: string;
    preferred_time: string;
    status: 'pending' | 'approved' | 'rescheduled' | 'rejected' | 'completed';
    notes: string | null;
    admin_notes: string | null;
    rescheduled_date: string | null;
    rescheduled_time: string | null;
    room: { id: number; code: string; floor: number };
    user: { id: number; name: string; email: string; phone: string | null };
    handled_by: { id: number; name: string } | null;
}

interface Props {
    visits: PaginatedData<VisitRow>;
    stats: {
        all: number;
        pending: number;
        approved: number;
        rescheduled: number;
        rejected: number;
    };
    filters: {
        search: string;
        status: string;
        per_page: number;
    };
}

const STATUS_MAP: Record<
    VisitRow['status'],
    { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }
> = {
    pending: { label: 'Menunggu', variant: 'outline' },
    approved: { label: 'Disetujui', variant: 'default' },
    rescheduled: { label: 'Ditunda / Jadwal Ulang', variant: 'secondary' },
    rejected: { label: 'Ditolak', variant: 'destructive' },
    completed: { label: 'Selesai', variant: 'secondary' },
};

function formatDate(dateString: string | null): string {
    if (!dateString) {
        return '-';
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(`${dateString.slice(0, 10)}T00:00:00`));
}

export default function AdminVisitsIndex({ visits, stats, filters }: Props) {
    const [selectedVisit, setSelectedVisit] = useState<VisitRow | null>(null);

    const form = useForm({
        status: 'approved',
        admin_notes: '',
        rescheduled_date: new Date().toISOString().slice(0, 10),
        rescheduled_time: '14:00',
    });

    useEffect(() => {
        if (!selectedVisit) {
            return;
        }
        form.clearErrors();
        form.setData({
            status:
                selectedVisit.status === 'pending'
                    ? 'approved'
                    : selectedVisit.status,
            admin_notes: selectedVisit.admin_notes ?? '',
            rescheduled_date:
                selectedVisit.rescheduled_date?.slice(0, 10) ??
                selectedVisit.preferred_date.slice(0, 10),
            rescheduled_time:
                selectedVisit.rescheduled_time ?? selectedVisit.preferred_time,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedVisit]);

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
        if (nextQuery.search !== '') cleaned.search = nextQuery.search;
        if (nextQuery.status !== 'all') cleaned.status = nextQuery.status;
        if (nextQuery.per_page !== 10) cleaned.per_page = nextQuery.per_page;
        if (nextQuery.page > 1) cleaned.page = nextQuery.page;

        router.get(RoomVisitController.index.url({ query: cleaned }), {}, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleRespond = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedVisit) {
            return;
        }
        form.post(RoomVisitController.respond.url(selectedVisit.id), {
            preserveScroll: true,
            onSuccess: () => setSelectedVisit(null),
        });
    };

    const columns = useMemo<ColumnDef<VisitRow>[]>(
        () => [
            {
                accessorKey: 'user.name',
                header: 'Pemohon',
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium">{row.original.user.name}</p>
                        <p className="text-xs text-muted-foreground">
                            {row.original.user.phone || row.original.user.email}
                        </p>
                    </div>
                ),
            },
            {
                accessorKey: 'room.code',
                header: 'Kamar',
                cell: ({ row }) => (
                    <span className="font-medium">
                        Kamar {row.original.room.code}
                    </span>
                ),
            },
            {
                accessorKey: 'preferred_date',
                header: 'Jadwal Diajukan',
                cell: ({ row }) => (
                    <div className="text-sm">
                        <p>{formatDate(row.original.preferred_date)}</p>
                        <p className="text-xs text-muted-foreground">
                            Pukul {row.original.preferred_time}
                        </p>
                    </div>
                ),
            },
            {
                accessorKey: 'status',
                header: 'Status & Estimasi',
                cell: ({ row }) => {
                    const badge = STATUS_MAP[row.original.status];
                    return (
                        <div className="flex flex-col items-start gap-1">
                            <Badge variant={badge.variant}>{badge.label}</Badge>
                            {row.original.status === 'rescheduled' &&
                                row.original.rescheduled_date && (
                                    <span className="text-xs text-muted-foreground">
                                        &rarr;{' '}
                                        {formatDate(
                                            row.original.rescheduled_date,
                                        )}{' '}
                                        ({row.original.rescheduled_time})
                                    </span>
                                )}
                            {row.original.admin_notes && (
                                <span className="max-w-xs truncate text-xs text-muted-foreground">
                                    {row.original.admin_notes}
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                id: 'actions',
                header: () => <div className="text-right">Aksi</div>,
                cell: ({ row }) => (
                    <div className="flex justify-end">
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedVisit(row.original)}
                        >
                            <CheckCircle2 data-icon="inline-start" />
                            Tanggapi
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Jadwal Kunjungan" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Jadwal Kunjungan Kamar
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Setujui, tunda dengan estimasi jam baru, atau tolak pengajuan survei kamar dari penghuni.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {[
                        { key: 'all', label: 'Semua', count: stats.all },
                        { key: 'pending', label: 'Menunggu', count: stats.pending },
                        { key: 'approved', label: 'Disetujui', count: stats.approved },
                        {
                            key: 'rescheduled',
                            label: 'Ditunda',
                            count: stats.rescheduled,
                        },
                        { key: 'rejected', label: 'Ditolak', count: stats.rejected },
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
                    paginated={visits}
                    query={filters}
                    searchPlaceholder="Cari nama pemohon atau kode kamar..."
                    onQueryChange={(next) =>
                        navigateWithFilters({
                            ...next,
                            status: filters.status,
                        })
                    }
                    emptyTitle="Belum ada pengajuan kunjungan"
                    emptyDescription="Pengajuan jadwal survei kamar dari penghuni akan tampil di sini."
                />
            </div>

            <Sheet
                open={selectedVisit !== null}
                onOpenChange={(open) => {
                    if (!open) setSelectedVisit(null);
                }}
            >
                <SheetContent className="w-full gap-0 p-0 sm:max-w-md">
                    <form
                        onSubmit={handleRespond}
                        className="flex h-full flex-col overflow-hidden"
                    >
                        <SheetHeader className="border-b px-6 py-5">
                            <div className="flex items-center gap-2.5">
                                <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <CalendarClock className="size-4" />
                                </div>
                                <div>
                                    <SheetTitle>
                                        Tanggapi Kunjungan Kamar{' '}
                                        {selectedVisit?.room.code}
                                    </SheetTitle>
                                    <SheetDescription className="mt-0.5">
                                        Pemohon: {selectedVisit?.user.name}
                                    </SheetDescription>
                                </div>
                            </div>
                        </SheetHeader>

                        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
                            <div className="grid gap-2">
                                <Label>Keputusan</Label>
                                <Select
                                    value={form.data.status}
                                    onValueChange={(val) =>
                                        form.setData('status', val)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectGroup>
                                            <SelectItem value="approved">
                                                Setujui Kunjungan
                                            </SelectItem>
                                            <SelectItem value="rescheduled">
                                                Tunda / Jadwal Ulang
                                            </SelectItem>
                                            <SelectItem value="rejected">
                                                Tolak Pengajuan
                                            </SelectItem>
                                            <SelectItem value="completed">
                                                Tandai Selesai
                                            </SelectItem>
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </div>

                            {form.data.status === 'rescheduled' && (
                                <div className="grid gap-4 rounded-lg border bg-muted/20 p-4">
                                    <div className="grid gap-2">
                                        <Label>Estimasi Tanggal Baru</Label>
                                        <DatePicker
                                            value={form.data.rescheduled_date}
                                            onChange={(val) =>
                                                form.setData(
                                                    'rescheduled_date',
                                                    val,
                                                )
                                            }
                                        />
                                        <InputError
                                            message={
                                                form.errors.rescheduled_date
                                            }
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="rescheduled-time">
                                            Estimasi Jam Baru
                                        </Label>
                                        <Input
                                            id="rescheduled-time"
                                            value={form.data.rescheduled_time}
                                            onChange={(e) =>
                                                form.setData(
                                                    'rescheduled_time',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Contoh: 14:30 WIB"
                                        />
                                        <InputError
                                            message={
                                                form.errors.rescheduled_time
                                            }
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="grid gap-2">
                                <Label htmlFor="visit-admin-notes">
                                    Alasan / Catatan untuk Pemohon
                                    {(form.data.status === 'rejected' ||
                                        form.data.status === 'rescheduled') &&
                                        ' *'}
                                </Label>
                                <Textarea
                                    id="visit-admin-notes"
                                    rows={4}
                                    value={form.data.admin_notes}
                                    onChange={(e) =>
                                        form.setData(
                                            'admin_notes',
                                            e.target.value,
                                        )
                                    }
                                    placeholder={
                                        form.data.status === 'rescheduled'
                                            ? 'Jelaskan alasan penundaan dan kapan bisa datang...'
                                            : form.data.status === 'rejected'
                                              ? 'Jelaskan alasan penolakan...'
                                              : 'Catatan tambahan (opsional)...'
                                    }
                                />
                                <InputError message={form.errors.admin_notes} />
                            </div>
                        </div>

                        <SheetFooter className="border-t bg-muted/20 px-6 py-4 sm:flex-row sm:justify-end">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setSelectedVisit(null)}
                                disabled={form.processing}
                            >
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing && (
                                    <Spinner data-icon="inline-start" />
                                )}
                                Simpan Keputusan
                            </Button>
                        </SheetFooter>
                    </form>
                </SheetContent>
            </Sheet>
        </>
    );
}

AdminVisitsIndex.layout = {
    breadcrumbs: [{ title: 'Jadwal Kunjungan', href: visitsIndex() }],
};
