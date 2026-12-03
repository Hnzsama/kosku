import { Pencil, Pin, PinOff, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { formatDateTime } from '@/lib/format';
import type { AnnouncementItem, RoomTargetOption } from '../types';
import { AUDIENCE_LABELS } from '../types';

export function AnnouncementCard({
    announcement,
    rooms,
    onTogglePin,
    onEdit,
    onDelete,
}: {
    announcement: AnnouncementItem;
    rooms: RoomTargetOption[];
    onTogglePin: (item: AnnouncementItem) => void;
    onEdit: (item: AnnouncementItem) => void;
    onDelete: (item: AnnouncementItem) => void;
}) {
    const getTargetSummary = (): string => {
        if (announcement.target_audience === 'floor') {
            const floors = announcement.target_meta?.floors ?? [];
            return floors.length > 0
                ? `Lantai ${floors.join(', ')}`
                : 'Lantai Tertentu';
        }
        if (announcement.target_audience === 'specific_rooms') {
            const ids = announcement.target_meta?.room_ids ?? [];
            const codes = rooms
                .filter((r) => ids.includes(r.id))
                .map((r) => r.code);
            return codes.length > 0
                ? `Kamar ${codes.join(', ')}`
                : 'Kamar Tertentu';
        }
        return AUDIENCE_LABELS.all;
    };

    return (
        <Card className="flex flex-col justify-between border-border/70 transition-colors hover:border-foreground/25">
            <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {announcement.is_pinned && (
                                <Badge
                                    variant="outline"
                                    className="border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                                >
                                    <Pin className="mr-1 size-3" />
                                    Disematkan
                                </Badge>
                            )}
                            <Badge variant="outline">{getTargetSummary()}</Badge>
                        </div>
                        <CardTitle className="pt-1 text-base">
                            {announcement.title}
                        </CardTitle>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="pb-3 text-sm">
                <p className="line-clamp-4 whitespace-pre-line text-muted-foreground">
                    {announcement.body}
                </p>
            </CardContent>

            <CardFooter className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                <span>
                    {announcement.created_by?.name ?? 'Admin'} •{' '}
                    {formatDateTime(announcement.published_at)}
                </span>

                <div className="flex items-center gap-1">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onTogglePin(announcement)}
                        aria-label={
                            announcement.is_pinned
                                ? 'Lepas sematan'
                                : 'Sematkan pengumuman'
                        }
                    >
                        {announcement.is_pinned ? (
                            <PinOff className="size-4" />
                        ) : (
                            <Pin className="size-4" />
                        )}
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(announcement)}
                        aria-label={`Edit ${announcement.title}`}
                    >
                        <Pencil className="size-4" />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => onDelete(announcement)}
                        aria-label={`Hapus ${announcement.title}`}
                    >
                        <Trash2 className="size-4" />
                    </Button>
                </div>
            </CardFooter>
        </Card>
    );
}
