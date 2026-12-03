import { Head } from '@inertiajs/react';
import { Megaphone, Pin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import type { TenantAnnouncementItem } from './types';

interface Props {
    announcements: TenantAnnouncementItem[];
}

function formatDate(dateString: string | null): string {
    if (!dateString) {
        return '-';
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    }).format(new Date(dateString));
}

export default function TenantAnnouncementsPage({ announcements }: Props) {
    return (
        <>
            <Head title="Pengumuman Kos" />

            <div className="flex flex-col gap-1">
                <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                    <Megaphone className="size-6 text-primary" />
                    Pengumuman Kos
                </h1>
                <p className="text-sm text-muted-foreground">
                    Informasi penting dan pemberitahuan terbaru dari pengelola kos.
                </p>
            </div>

            {announcements.length === 0 ? (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                        <Megaphone className="size-8 text-muted-foreground" />
                        <p className="font-medium">Belum ada pengumuman</p>
                        <p className="text-sm text-muted-foreground">
                            Pengumuman dari pengelola kos akan tampil di sini.
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {announcements.map((item) => (
                        <Card key={item.id}>
                            <CardContent className="flex flex-col gap-2.5 p-5">
                                <div className="flex items-start justify-between gap-2">
                                    <h2 className="text-base font-semibold">
                                        {item.title}
                                    </h2>
                                    {item.is_pinned && (
                                        <Badge
                                            variant="secondary"
                                            className="shrink-0 gap-1 text-[11px]"
                                        >
                                            <Pin className="size-3" />
                                            Penting
                                        </Badge>
                                    )}
                                </div>
                                <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                                    {item.content}
                                </p>
                                <span className="text-xs text-muted-foreground">
                                    Dipublikasikan {formatDate(item.published_at)}
                                </span>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </>
    );
}
