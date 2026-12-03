import { Head } from '@inertiajs/react';
import {
    BedDouble,
    CalendarCheck,
    CalendarClock,
    ChevronLeft,
    ChevronRight,
    Info,
    MessageCircle,
    Phone,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    TenantBookSheet,
    TenantRoomDetailSheet,
    TenantVisitSheet,
} from './components/tenant-room-action-sheets';
import type {
    ContactPersonInfo,
    TenantRoomItem,
    TenantRoomTypeItem,
    TenantVisitItem,
} from './types';

interface Props {
    roomTypes: TenantRoomTypeItem[];
    rooms: TenantRoomItem[];
    visits: TenantVisitItem[];
    contactPerson: ContactPersonInfo;
}

function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

function formatDate(dateString: string | null): string {
    if (!dateString) {
        return '-';
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(`${dateString}T00:00:00`));
}

const ROOM_STATUS_MAP: Record<
    TenantRoomItem['status'],
    { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }
> = {
    available: { label: 'Tersedia', variant: 'default' },
    booked: { label: 'Booked', variant: 'secondary' },
    occupied: { label: 'Terisi', variant: 'outline' },
    maintenance: { label: 'Perbaikan', variant: 'destructive' },
};

const VISIT_STATUS_MAP: Record<
    TenantVisitItem['status'],
    { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }
> = {
    pending: { label: 'Menunggu Konfirmasi', variant: 'outline' },
    approved: { label: 'Disetujui', variant: 'default' },
    rescheduled: { label: 'Ditunda / Jadwal Ulang', variant: 'secondary' },
    rejected: { label: 'Ditolak', variant: 'destructive' },
    completed: { label: 'Selesai', variant: 'secondary' },
};

export default function TenantRoomsPage({
    roomTypes,
    rooms,
    visits,
    contactPerson,
}: Props) {
    const [selectedTypeId, setSelectedTypeId] = useState<number | 'all'>('all');
    const [onlyAvailable, setOnlyAvailable] = useState(true);
    const [detailRoom, setDetailRoom] = useState<TenantRoomItem | null>(null);
    const [visitRoom, setVisitRoom] = useState<TenantRoomItem | null>(null);
    const [bookRoom, setBookRoom] = useState<TenantRoomItem | null>(null);
    const [activeImageIdx, setActiveImageIdx] = useState<Record<number, number>>(
        {},
    );

    const filteredRooms = useMemo(() => {
        return rooms.filter((room) => {
            if (selectedTypeId !== 'all' && room.room_type_id !== selectedTypeId) {
                return false;
            }
            if (onlyAvailable && room.status !== 'available') {
                return false;
            }
            return true;
        });
    }, [rooms, selectedTypeId, onlyAvailable]);

    return (
        <>
            <Head title="Daftar Kamar Kos" />

            {/* Header + Contact Person CTA */}
            <div className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-6 sm:flex-row sm:items-center">
                <div className="flex flex-col gap-1">
                    <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                        <BedDouble className="size-6 text-primary" />
                        Kamar & Tipe Tersedia
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Lihat tipe kamar, jadwalkan kunjungan langsung via web, atau booking kamar dengan pembayaran DP otomatis.
                    </p>
                </div>

                {contactPerson.phone && (
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="outline" size="sm" asChild>
                            <a href={`tel:${contactPerson.phone}`}>
                                <Phone data-icon="inline-start" />
                                {contactPerson.phone}
                            </a>
                        </Button>
                        {contactPerson.whatsapp_number && (
                            <Button size="sm" asChild>
                                <a
                                    href={`https://wa.me/${contactPerson.whatsapp_number}?text=${encodeURIComponent(`Halo ${contactPerson.name}, saya butuh info lebih lanjut mengenai kamar kos.`)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <MessageCircle data-icon="inline-start" />
                                    Chat CP ({contactPerson.name})
                                </a>
                            </Button>
                        )}
                    </div>
                )}
            </div>

            {/* Room Types Overview */}
            <div className="grid gap-4 md:grid-cols-3">
                {roomTypes.map((type) => (
                    <Card key={type.id} className="flex flex-col justify-between">
                        <CardHeader className="pb-3">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <CardTitle className="text-base">
                                        {type.name}
                                    </CardTitle>
                                    <CardDescription className="mt-1">
                                        {type.description}
                                    </CardDescription>
                                </div>
                                <Badge
                                    variant={
                                        type.available_rooms > 0
                                            ? 'default'
                                            : 'secondary'
                                    }
                                    className="shrink-0"
                                >
                                    {type.available_rooms} / {type.total_rooms}{' '}
                                    Kosong
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-3">
                            <div className="flex items-baseline justify-between rounded-lg bg-muted/30 px-3.5 py-2.5">
                                <span className="text-lg font-bold tabular-nums text-primary">
                                    {formatRupiah(type.base_monthly_price)}
                                    <span className="text-xs font-normal text-muted-foreground">
                                        {' '}
                                        / bln
                                    </span>
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    Deposit {formatRupiah(type.deposit_amount)}
                                </span>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                                {type.facilities.map((fac) => (
                                    <Badge
                                        key={fac}
                                        variant="outline"
                                        className="text-[11px]"
                                    >
                                        {fac}
                                    </Badge>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Filters + Unit Grid */}
            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1 rounded-lg border bg-muted/40 p-1">
                        <button
                            type="button"
                            onClick={() => setSelectedTypeId('all')}
                            className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                                selectedTypeId === 'all'
                                    ? 'bg-background text-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            Semua Tipe
                        </button>
                        {roomTypes.map((type) => (
                            <button
                                key={type.id}
                                type="button"
                                onClick={() => setSelectedTypeId(type.id)}
                                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                                    selectedTypeId === type.id
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {type.name}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={() => setOnlyAvailable((v) => !v)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                            onlyAvailable
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-card text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        {onlyAvailable
                            ? 'Hanya Kamar Tersedia'
                            : 'Tampilkan Semua Status'}
                    </button>
                </div>

                {filteredRooms.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                            <BedDouble className="size-8 text-muted-foreground" />
                            <p className="font-medium">
                                Tidak ada kamar yang cocok dengan filter
                            </p>
                            <p className="text-sm text-muted-foreground">
                                Hubungi {contactPerson.name} untuk informasi ketersediaan kamar terbaru.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredRooms.map((room) => {
                            const badge = ROOM_STATUS_MAP[room.status];
                            const isAvailable = room.status === 'available';

                            return (
                                <Card
                                    key={room.id}
                                    className="flex flex-col justify-between overflow-hidden"
                                >
                                    {room.images.length > 0 && (
                                        <div className="relative aspect-[3/2] w-full overflow-hidden bg-muted">
                                            <img
                                                src={
                                                    room.images[
                                                        activeImageIdx[
                                                            room.id
                                                        ] ?? 0
                                                    ]?.url
                                                }
                                                alt={`Foto Kamar ${room.code}`}
                                                className="size-full object-cover"
                                            />
                                            {room.images.length > 1 && (
                                                <>
                                                    <button
                                                        type="button"
                                                        aria-label="Foto sebelumnya"
                                                        onClick={() =>
                                                            setActiveImageIdx(
                                                                (prev) => {
                                                                    const curr =
                                                                        prev[
                                                                            room
                                                                                .id
                                                                        ] ?? 0;
                                                                    return {
                                                                        ...prev,
                                                                        [room.id]:
                                                                            (curr -
                                                                                1 +
                                                                                room
                                                                                    .images
                                                                                    .length) %
                                                                            room
                                                                                .images
                                                                                .length,
                                                                    };
                                                                },
                                                            )
                                                        }
                                                        className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-black/55 p-1 text-white hover:bg-black/75"
                                                    >
                                                        <ChevronLeft className="size-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        aria-label="Foto berikutnya"
                                                        onClick={() =>
                                                            setActiveImageIdx(
                                                                (prev) => {
                                                                    const curr =
                                                                        prev[
                                                                            room
                                                                                .id
                                                                        ] ?? 0;
                                                                    return {
                                                                        ...prev,
                                                                        [room.id]:
                                                                            (curr +
                                                                                1) %
                                                                            room
                                                                                .images
                                                                                .length,
                                                                    };
                                                                },
                                                            )
                                                        }
                                                        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-black/55 p-1 text-white hover:bg-black/75"
                                                    >
                                                        <ChevronRight className="size-4" />
                                                    </button>
                                                    <span className="absolute right-2 bottom-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white">
                                                        {(activeImageIdx[
                                                            room.id
                                                        ] ?? 0) + 1}{' '}
                                                        / {room.images.length}
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                    )}
                                    <CardContent className="flex flex-col gap-3 p-5">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <p className="text-lg font-bold">
                                                    Kamar {room.code}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {room.room_type_name} ·
                                                    Lantai {room.floor}
                                                </p>
                                            </div>
                                            <Badge variant={badge.variant}>
                                                {badge.label}
                                            </Badge>
                                        </div>

                                        <div>
                                            <p className="text-base font-semibold tabular-nums text-primary">
                                                {formatRupiah(
                                                    room.monthly_price,
                                                )}
                                                <span className="text-xs font-normal text-muted-foreground">
                                                    {' '}
                                                    / bln
                                                </span>
                                            </p>
                                            {room.deposit_amount > 0 && (
                                                <p className="text-[11px] text-muted-foreground tabular-nums">
                                                    Deposit:{' '}
                                                    {formatRupiah(
                                                        room.deposit_amount,
                                                    )}
                                                </p>
                                            )}
                                        </div>

                                        {room.facilities.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5">
                                                {room.facilities
                                                    .slice(0, 4)
                                                    .map((facility) => (
                                                        <Badge
                                                            key={facility}
                                                            variant="secondary"
                                                            className="text-[11px] font-normal"
                                                        >
                                                            {facility}
                                                        </Badge>
                                                    ))}
                                                {room.facilities.length > 4 && (
                                                    <Badge
                                                        variant="outline"
                                                        className="text-[11px] font-normal"
                                                    >
                                                        +
                                                        {room.facilities.length -
                                                            4}{' '}
                                                        lainnya
                                                    </Badge>
                                                )}
                                            </div>
                                        )}

                                        {room.notes && (
                                            <p className="line-clamp-2 text-xs text-muted-foreground">
                                                {room.notes}
                                            </p>
                                        )}

                                        <div className="mt-1 flex flex-col gap-2">
                                            <Button
                                                size="sm"
                                                variant="secondary"
                                                className="w-full"
                                                onClick={() =>
                                                    setDetailRoom(room)
                                                }
                                            >
                                                <Info data-icon="inline-start" />
                                                Detail & Fasilitas Kamar
                                            </Button>

                                            {isAvailable && (
                                                <div className="flex flex-col gap-2 sm:flex-row">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="flex-1"
                                                        onClick={() =>
                                                            setVisitRoom(room)
                                                        }
                                                    >
                                                        <CalendarClock data-icon="inline-start" />
                                                        Kunjungan
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        className="flex-1"
                                                        onClick={() =>
                                                            setBookRoom(room)
                                                        }
                                                    >
                                                        <CalendarCheck data-icon="inline-start" />
                                                        Booking
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Tenant Visit Request History */}
            {visits.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <CalendarClock className="size-4 text-primary" />
                            Riwayat Jadwal Kunjungan Anda
                        </CardTitle>
                        <CardDescription>
                            Status persetujuan pengelola beserta alasan atau estimasi jadwal ulang.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-3 md:grid-cols-2">
                        {visits.map((visit) => {
                            const badge = VISIT_STATUS_MAP[visit.status];
                            return (
                                <div
                                    key={visit.id}
                                    className="flex flex-col gap-2 rounded-lg border p-4"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="font-semibold">
                                                Kamar {visit.room_code}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                Pengajuan:{' '}
                                                {formatDate(visit.preferred_date)}{' '}
                                                · {visit.preferred_time}
                                            </p>
                                        </div>
                                        <Badge variant={badge.variant}>
                                            {badge.label}
                                        </Badge>
                                    </div>

                                    {visit.status === 'rescheduled' &&
                                        visit.rescheduled_date && (
                                            <div className="rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                                                <span className="font-semibold">
                                                    Estimasi Jadwal Baru:{' '}
                                                </span>
                                                {formatDate(
                                                    visit.rescheduled_date,
                                                )}{' '}
                                                pukul {visit.rescheduled_time}
                                            </div>
                                        )}

                                    {visit.admin_notes && (
                                        <div className="rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                                            <span className="font-semibold text-foreground">
                                                Catatan Pengelola:{' '}
                                            </span>
                                            {visit.admin_notes}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </CardContent>
                </Card>
            )}

            <TenantRoomDetailSheet
                room={detailRoom}
                onOpenChange={(open) => {
                    if (!open) setDetailRoom(null);
                }}
                onRequestVisit={(room) => setVisitRoom(room)}
                onRequestBook={(room) => setBookRoom(room)}
            />

            <TenantVisitSheet
                room={visitRoom}
                onOpenChange={(open) => {
                    if (!open) setVisitRoom(null);
                }}
            />

            <TenantBookSheet
                room={bookRoom}
                onOpenChange={(open) => {
                    if (!open) setBookRoom(null);
                }}
            />
        </>
    );
}
