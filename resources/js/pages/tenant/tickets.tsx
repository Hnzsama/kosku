import { Head } from '@inertiajs/react';
import { Plus, Wrench } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { TenantTicketSheet } from './components/tenant-ticket-sheet';
import type { TenantTicketItem } from './types';

interface Props {
    tickets: TenantTicketItem[];
    canCreateTicket: boolean;
}

function formatDate(dateString: string | null): string {
    if (!dateString) {
        return '-';
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(dateString));
}

const TICKET_STATUS_MAP: Record<
    TenantTicketItem['status'],
    { label: string; variant: 'default' | 'secondary' | 'outline' }
> = {
    open: { label: 'Menunggu', variant: 'outline' },
    in_progress: { label: 'Diproses', variant: 'secondary' },
    resolved: { label: 'Selesai', variant: 'default' },
    closed: { label: 'Ditutup', variant: 'secondary' },
};

export default function TenantTicketsPage({ tickets, canCreateTicket }: Props) {
    const [sheetOpen, setSheetOpen] = useState(false);

    return (
        <>
            <Head title="Komplain & Perbaikan" />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                        <Wrench className="size-6 text-primary" />
                        Komplain & Perbaikan
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Laporkan kendala fasilitas kamar dan pantau progres penanganannya.
                    </p>
                </div>

                {canCreateTicket && (
                    <Button size="sm" onClick={() => setSheetOpen(true)}>
                        <Plus data-icon="inline-start" />
                        Ajukan Komplain
                    </Button>
                )}
            </div>

            {tickets.length === 0 ? (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                        <Wrench className="size-8 text-muted-foreground" />
                        <p className="font-medium">Belum ada komplain</p>
                        <p className="text-sm text-muted-foreground">
                            Jika ada fasilitas kamar yang bermasalah, ajukan komplain baru.
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {tickets.map((ticket) => {
                        const badge = TICKET_STATUS_MAP[ticket.status];
                        return (
                            <Card key={ticket.id}>
                                <CardContent className="flex flex-col gap-3 p-5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="font-semibold">
                                                {ticket.title}
                                            </p>
                                            <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-xs text-muted-foreground">
                                                <span className="whitespace-nowrap">
                                                    {ticket.ticket_number}
                                                </span>
                                                <span>·</span>
                                                <span className="whitespace-nowrap">
                                                    Kamar {ticket.room_code}
                                                </span>
                                                <span>·</span>
                                                <span className="whitespace-nowrap">
                                                    {formatDate(ticket.created_at)}
                                                </span>
                                            </p>
                                        </div>
                                        <Badge variant={badge.variant}>
                                            {badge.label}
                                        </Badge>
                                    </div>
                                    <p className="text-sm leading-relaxed text-muted-foreground">
                                        {ticket.description}
                                    </p>
                                    {ticket.resolution_notes && (
                                        <div className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                                            <span className="font-semibold text-foreground">
                                                Catatan Penjaga:{' '}
                                            </span>
                                            {ticket.resolution_notes}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            <TenantTicketSheet open={sheetOpen} onOpenChange={setSheetOpen} />
        </>
    );
}
