import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    BedDouble,
    CalendarCheck,
    CalendarClock,
    ChevronLeft,
    ChevronRight,
    Info,
    LogIn,
    MapPin,
    MessageCircle,
    Phone,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { ThemeToggle } from '@/components/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { dashboard, login } from '@/routes';
import {
    TenantBookSheet,
    TenantRoomDetailSheet,
    TenantVisitSheet,
} from './tenant/components/tenant-room-action-sheets';
import type {
    ContactPersonInfo,
    TenantRoomItem,
    TenantRoomTypeItem,
} from './tenant/types';

interface Props {
    kos: {
        name: string;
        address: string;
    };
    roomTypes: TenantRoomTypeItem[];
    rooms: TenantRoomItem[];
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

const ROOM_STATUS_MAP: Record<
    TenantRoomItem['status'],
    { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }
> = {
    available: { label: 'Tersedia', variant: 'default' },
    booked: { label: 'Booked', variant: 'secondary' },
    occupied: { label: 'Terisi', variant: 'outline' },
    maintenance: { label: 'Perbaikan', variant: 'destructive' },
};

export default function HomePage({
    kos,
    roomTypes,
    rooms,
    contactPerson,
}: Props) {
    const { auth } = usePage().props;
    const isTenant = auth.user?.role === 'tenant';
    const isAdmin =
        auth.user?.role === 'owner' || auth.user?.role === 'staff';

    const [selectedTypeId, setSelectedTypeId] = useState<number | 'all'>('all');
    const [onlyAvailable, setOnlyAvailable] = useState(true);
    const [detailRoom, setDetailRoom] = useState<TenantRoomItem | null>(null);
    const [visitRoom, setVisitRoom] = useState<TenantRoomItem | null>(null);
    const [bookRoom, setBookRoom] = useState<TenantRoomItem | null>(null);
    const [activeImageIdx, setActiveImageIdx] = useState<
        Record<number, number>
    >({});

    const totalAvailable = useMemo(
        () => rooms.filter((r) => r.status === 'available').length,
        [rooms],
    );

    const filteredRooms = useMemo(() => {
        return rooms.filter((room) => {
            if (
                selectedTypeId !== 'all' &&
                room.room_type_id !== selectedTypeId
            ) {
                return false;
            }
            if (onlyAvailable && room.status !== 'available') {
                return false;
            }
            return true;
        });
    }, [rooms, selectedTypeId, onlyAvailable]);

    const handleRequestVisit = (room: TenantRoomItem) => {
        if (!auth.user) {
            router.visit(login());
            return;
        }
        if (isTenant) {
            setVisitRoom(room);
        }
    };

    const handleRequestBook = (room: TenantRoomItem) => {
        if (!auth.user) {
            router.visit(login());
            return;
        }
        if (isTenant) {
            setBookRoom(room);
        }
    };

    return (
        <div className="flex min-h-screen flex-col bg-background">
            <Head title={`${kos.name} — Daftar Kamar & Hunian Kos`}>
                <meta
                    name="description"
                    content={`Lihat kamar tersedia, fasilitas lengkap, harga sewa, jadwalkan kunjungan, dan booking online di ${kos.name}.`}
                />
                <meta
                    property="og:title"
                    content={`${kos.name} — Daftar Kamar & Hunian Kos`}
                />
                <meta
                    property="og:description"
                    content={`Lihat kamar tersedia, fasilitas lengkap, harga sewa, jadwalkan kunjungan, dan booking online di ${kos.name}.`}
                />
            </Head>

            {/* Public Top Header */}
            <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-xs">
                <div className="mx-auto flex h-16 w-full max-w-screen-2xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                    <Link href="/" className="flex items-center gap-2.5">
                        <div className="flex size-9 items-center justify-center overflow-hidden rounded-lg bg-white shadow-xs ring-1 ring-border">
                            <AppLogoIcon className="size-8 object-contain" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-base leading-tight font-semibold tracking-tight">
                                {kos.name}
                            </span>
                            {kos.address && (
                                <span className="hidden items-center gap-1 text-[11px] text-muted-foreground sm:inline-flex">
                                    <MapPin className="size-3" />
                                    {kos.address}
                                </span>
                            )}
                        </div>
                    </Link>

                    <div className="flex items-center gap-2">
                        <ThemeToggle />
                        {auth.user ? (
                            <Button size="sm" asChild>
                                <Link href={dashboard()}>
                                    {isTenant
                                        ? 'Portal Penghuni'
                                        : 'Dashboard Admin'}
                                </Link>
                            </Button>
                        ) : (
                            <Button size="sm" asChild>
                                <Link href={login()}>
                                    <LogIn data-icon="inline-start" />
                                    Masuk
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            </header>

            <main className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
                {/* Hero & Contact Person */}
                <div className="flex flex-col gap-4 rounded-xl border bg-card p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="default">
                                {totalAvailable} Kamar Tersedia
                            </Badge>
                            <Badge variant="outline">
                                {roomTypes.length} Tipe Kamar
                            </Badge>
                        </div>
                        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            Selamat Datang di {kos.name}
                        </h1>
                        <p className="max-w-2xl text-sm text-muted-foreground">
                            Jelajahi pilihan kamar, cek fasilitas dan inventaris
                            lengkap, jadwalkan survei kunjungan, atau langsung
                            booking kamar secara online.
                        </p>
                    </div>

                    <Card className="shrink-0 border-primary/20 bg-primary/5 sm:max-w-sm">
                        <CardContent className="flex flex-col gap-2.5 p-4">
                            <div className="text-xs font-medium text-muted-foreground">
                                Contact Person · {contactPerson.name}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {contactPerson.phone && (
                                    <Button variant="outline" size="sm" asChild>
                                        <a href={`tel:${contactPerson.phone}`}>
                                            <Phone data-icon="inline-start" />
                                            {contactPerson.phone}
                                        </a>
                                    </Button>
                                )}
                                {contactPerson.whatsapp_number && (
                                    <Button size="sm" asChild>
                                        <a
                                            href={`https://wa.me/${contactPerson.whatsapp_number}?text=${encodeURIComponent(`Halo ${contactPerson.name}, saya ingin bertanya mengenai ketersediaan kamar di ${kos.name}.`)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <MessageCircle data-icon="inline-start" />
                                            WhatsApp
                                        </a>
                                    </Button>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Room Types Overview */}
                {roomTypes.length > 0 && (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {roomTypes.map((type) => (
                            <Card
                                key={type.id}
                                className="flex flex-col justify-between"
                            >
                                <CardHeader className="pb-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <CardTitle className="text-base">
                                            {type.name}
                                        </CardTitle>
                                        <Badge
                                            variant={
                                                type.available_rooms > 0
                                                    ? 'default'
                                                    : 'secondary'
                                            }
                                        >
                                            {type.available_rooms} /{' '}
                                            {type.total_rooms} Kosong
                                        </Badge>
                                    </div>
                                    {type.description && (
                                        <CardDescription>
                                            {type.description}
                                        </CardDescription>
                                    )}
                                </CardHeader>
                                <CardContent className="flex flex-col gap-3">
                                    <div className="flex items-baseline justify-between">
                                        <span className="text-lg font-bold tabular-nums text-primary">
                                            {formatRupiah(
                                                type.base_monthly_price,
                                            )}
                                            <span className="text-xs font-normal text-muted-foreground">
                                                {' '}
                                                / bulan
                                            </span>
                                        </span>
                                        {type.deposit_amount > 0 && (
                                            <span className="text-xs text-muted-foreground">
                                                Deposit{' '}
                                                {formatRupiah(
                                                    type.deposit_amount,
                                                )}
                                            </span>
                                        )}
                                    </div>
                                    {type.facilities.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5">
                                            {type.facilities.map((facility) => (
                                                <Badge
                                                    key={facility}
                                                    variant="outline"
                                                    className="text-[11px] font-normal"
                                                >
                                                    {facility}
                                                </Badge>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                {/* Filter & Room Grid */}
                <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setSelectedTypeId('all')}
                                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                    selectedTypeId === 'all'
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-card text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                Semua Tipe
                            </button>
                            {roomTypes.map((type) => (
                                <button
                                    key={type.id}
                                    type="button"
                                    onClick={() => setSelectedTypeId(type.id)}
                                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                        selectedTypeId === type.id
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-card text-muted-foreground hover:text-foreground'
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
                                    Hubungi {contactPerson.name} untuk
                                    informasi ketersediaan kamar terbaru.
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredRooms.map((room) => {
                                const badge = ROOM_STATUS_MAP[room.status];
                                const isAvailable =
                                    room.status === 'available';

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
                                                                            ] ??
                                                                            0;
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
                                                                            ] ??
                                                                            0;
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
                                                            /{' '}
                                                            {room.images.length}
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
                                                    {room.facilities.length >
                                                        4 && (
                                                        <Badge
                                                            variant="outline"
                                                            className="text-[11px] font-normal"
                                                        >
                                                            +
                                                            {room.facilities
                                                                .length - 4}{' '}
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

                                                {isAvailable && !isAdmin && (
                                                    <div className="flex flex-col gap-2 sm:flex-row">
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="flex-1"
                                                            onClick={() =>
                                                                handleRequestVisit(
                                                                    room,
                                                                )
                                                            }
                                                        >
                                                            <CalendarClock data-icon="inline-start" />
                                                            Kunjungan
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            className="flex-1"
                                                            onClick={() =>
                                                                handleRequestBook(
                                                                    room,
                                                                )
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
            </main>

            <TenantRoomDetailSheet
                room={detailRoom}
                onOpenChange={(open) => {
                    if (!open) setDetailRoom(null);
                }}
                onRequestVisit={handleRequestVisit}
                onRequestBook={handleRequestBook}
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
        </div>
    );
}
