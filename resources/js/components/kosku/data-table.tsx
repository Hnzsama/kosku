import type { ColumnDef } from '@tanstack/react-table';
import {
    flexRender,
    getCoreRowModel,
    useReactTable,
} from '@tanstack/react-table';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    Search,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { EmptyState } from '@/components/kosku/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useDebouncedValue } from '@/hooks/use-debounce';

export type PaginatedData<TData> = {
    data: TData[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
};

export type DataTableQuery = {
    search?: string;
    sort?: string;
    direction?: 'asc' | 'desc';
    per_page?: number;
    page?: number;
};

type DataTableProps<TData> = {
    columns: ColumnDef<TData, unknown>[];
    paginated: PaginatedData<TData>;
    query?: DataTableQuery;
    searchPlaceholder?: string;
    emptyTitle?: string;
    emptyDescription?: string;
    filtersSlot?: React.ReactNode;
    onQueryChange: (nextQuery: DataTableQuery) => void;
};

export function DataTable<TData>({
    columns,
    paginated,
    query = {},
    searchPlaceholder = 'Cari data...',
    emptyTitle = 'Data belum tersedia',
    emptyDescription = 'Belum ada data yang cocok dengan filter atau pencarian saat ini.',
    filtersSlot,
    onQueryChange,
}: DataTableProps<TData>) {
    const [searchInput, setSearchInput] = useState(query.search ?? '');
    const debouncedSearch = useDebouncedValue(searchInput, 350);
    const isInitialMount = useRef(true);

    useEffect(() => {
        setSearchInput(query.search ?? '');
    }, [query.search]);

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }

        if (debouncedSearch !== (query.search ?? '')) {
            onQueryChange({
                ...query,
                search: debouncedSearch || undefined,
                page: 1,
            });
        }
    }, [debouncedSearch]);

    const table = useReactTable({
        data: paginated.data,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        manualSorting: true,
        pageCount: paginated.last_page,
    });

    const handleSort = (columnId: string) => {
        const isSameColumn = query.sort === columnId;
        const nextDirection: 'asc' | 'desc' =
            isSameColumn && query.direction === 'asc' ? 'desc' : 'asc';

        onQueryChange({
            ...query,
            sort: columnId,
            direction: nextDirection,
            page: 1,
        });
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder={searchPlaceholder}
                        className="pr-9 pl-9"
                    />
                    {searchInput && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute top-1/2 right-1 size-7 -translate-y-1/2"
                            onClick={() => setSearchInput('')}
                            aria-label="Hapus pencarian"
                        >
                            <X className="size-3.5" />
                        </Button>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {filtersSlot}
                    <Select
                        value={String(paginated.per_page)}
                        onValueChange={(value) =>
                            onQueryChange({
                                ...query,
                                per_page: Number(value),
                                page: 1,
                            })
                        }
                    >
                        <SelectTrigger className="w-[110px]">
                            <SelectValue placeholder="Baris" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="10">10 / hal</SelectItem>
                            <SelectItem value="25">25 / hal</SelectItem>
                            <SelectItem value="50">50 / hal</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {paginated.data.length === 0 ? (
                <EmptyState title={emptyTitle} description={emptyDescription} />
            ) : (
                <div className="overflow-hidden rounded-xl border border-sidebar-border/70 bg-card dark:border-sidebar-border">
                    <Table>
                        <TableHeader>
                            {table.getHeaderGroups().map((headerGroup) => (
                                <TableRow key={headerGroup.id}>
                                    {headerGroup.headers.map((header) => {
                                        const canSort =
                                            header.column.columnDef
                                                .enableSorting === true;
                                        const isSorted =
                                            query.sort === header.column.id;

                                        return (
                                            <TableHead key={header.id}>
                                                {header.isPlaceholder ? null : canSort ? (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        className="-ml-3 h-8 font-medium"
                                                        onClick={() =>
                                                            handleSort(
                                                                header.column.id,
                                                            )
                                                        }
                                                    >
                                                        {flexRender(
                                                            header.column
                                                                .columnDef
                                                                .header,
                                                            header.getContext(),
                                                        )}
                                                        {isSorted ? (
                                                            query.direction ===
                                                            'asc' ? (
                                                                <ArrowUp className="ml-1.5 size-3.5" />
                                                            ) : (
                                                                <ArrowDown className="ml-1.5 size-3.5" />
                                                            )
                                                        ) : (
                                                            <ArrowUpDown className="ml-1.5 size-3.5 opacity-50" />
                                                        )}
                                                    </Button>
                                                ) : (
                                                    flexRender(
                                                        header.column.columnDef
                                                            .header,
                                                        header.getContext(),
                                                    )
                                                )}
                                            </TableHead>
                                        );
                                    })}
                                </TableRow>
                            ))}
                        </TableHeader>
                        <TableBody>
                            {table.getRowModel().rows.map((row) => (
                                <TableRow key={row.id}>
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext(),
                                            )}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}

            <div className="flex flex-col items-center justify-between gap-3 text-sm text-muted-foreground sm:flex-row">
                <div>
                    {paginated.total > 0 ? (
                        <span>
                            Menampilkan {paginated.from ?? 0}–{paginated.to ?? 0}{' '}
                            dari {paginated.total} data
                        </span>
                    ) : (
                        <span>0 data</span>
                    )}
                </div>

                {paginated.last_page > 1 && (
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={paginated.current_page <= 1}
                            onClick={() =>
                                onQueryChange({
                                    ...query,
                                    page: paginated.current_page - 1,
                                })
                            }
                        >
                            <ChevronLeft className="mr-1 size-4" />
                            Sebelumnya
                        </Button>
                        <span className="px-2 text-xs font-medium">
                            Hal {paginated.current_page} / {paginated.last_page}
                        </span>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={
                                paginated.current_page >= paginated.last_page
                            }
                            onClick={() =>
                                onQueryChange({
                                    ...query,
                                    page: paginated.current_page + 1,
                                })
                            }
                        >
                            Berikutnya
                            <ChevronRight className="ml-1 size-4" />
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
