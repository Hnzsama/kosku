import { AlertTriangle, BellRing } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { formatDateTime } from '@/lib/format';
import type { NotificationLogItem } from '../types';
import { NOTIFICATION_STATUS_STYLE, TEMPLATE_KEY_LABELS } from '../types';

export function NotificationLogDetailSheet({
    log,
    onClose,
}: {
    log: NotificationLogItem | null;
    onClose: () => void;
}) {
    return (
        <Sheet
            open={log !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <SheetContent className="w-full gap-0 p-0 sm:max-w-lg">
                <div className="flex h-full flex-col overflow-hidden">
                    <SheetHeader className="border-b px-6 py-5">
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <BellRing className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>Detail Log Notifikasi</SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    {log?.recipient} •{' '}
                                    {log
                                        ? (TEMPLATE_KEY_LABELS[
                                              log.template_key
                                          ] ?? log.template_key)
                                        : ''}
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    {log && (
                        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm">
                            {log.error_message && (
                                <Alert variant="destructive">
                                    <AlertTriangle className="size-4" />
                                    <AlertTitle>Pesan Error</AlertTitle>
                                    <AlertDescription>
                                        {log.error_message}
                                    </AlertDescription>
                                </Alert>
                            )}

                            <div className="grid grid-cols-2 gap-4 rounded-xl border bg-muted/20 p-4">
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Status
                                    </div>
                                    <div className="mt-0.5 font-medium">
                                        {
                                            NOTIFICATION_STATUS_STYLE[
                                                log.status
                                            ].label
                                        }
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Percobaan
                                    </div>
                                    <div className="mt-0.5 font-medium">
                                        {log.attempts}x ({log.provider})
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Dibuat
                                    </div>
                                    <div className="mt-0.5 text-xs">
                                        {formatDateTime(log.created_at)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Terkirim
                                    </div>
                                    <div className="mt-0.5 text-xs">
                                        {formatDateTime(log.sent_at)}
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-2">
                                <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Isi Pesan (Payload)
                                </div>
                                {log.payload?.subject && (
                                    <div className="font-medium">
                                        Subjek: {log.payload.subject}
                                    </div>
                                )}
                                <div className="rounded-xl border bg-muted/20 p-4 text-xs whitespace-pre-line text-muted-foreground">
                                    {log.payload?.body ??
                                        JSON.stringify(log.payload, null, 2)}
                                </div>
                            </div>
                        </div>
                    )}

                    <SheetFooter className="border-t bg-muted/20 px-6 py-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Tutup
                        </Button>
                    </SheetFooter>
                </div>
            </SheetContent>
        </Sheet>
    );
}
