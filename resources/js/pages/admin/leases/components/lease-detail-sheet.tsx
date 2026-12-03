import { FileSignature } from 'lucide-react';
import { StatusBadge } from '@/components/kosku/status-badge';
import { Badge } from '@/components/ui/badge';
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
import { formatDate, formatRupiah } from '@/lib/format';
import type { LeaseItem } from '../types';

export function LeaseDetailSheet({
    lease,
    onClose,
}: {
    lease: LeaseItem | null;
    onClose: () => void;
}) {
    return (
        <Sheet
            open={lease !== null}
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
                                <FileSignature className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>
                                    Kontrak Kamar {lease?.room.code}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    {lease?.tenant.user.name} •{' '}
                                    {lease?.room.room_type.name}
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    {lease && (
                        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm">
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    Status Kontrak
                                </span>
                                <StatusBadge
                                    domain="lease"
                                    status={lease.status}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4 rounded-xl border bg-muted/20 p-4">
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Tanggal Booking
                                    </div>
                                    <div className="mt-0.5 font-medium">
                                        {formatDate(lease.booking_date)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Tanggal Check-in
                                    </div>
                                    <div className="mt-0.5 font-medium">
                                        {formatDate(lease.check_in_date)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Tanggal Selesai
                                    </div>
                                    <div className="mt-0.5 font-medium">
                                        {formatDate(lease.end_date)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Jatuh Tempo Bulanan
                                    </div>
                                    <div className="mt-0.5 font-medium">
                                        Tanggal {lease.due_day}
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-2">
                                <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Ringkasan Finansial
                                </div>
                                <div className="grid grid-cols-2 gap-3 rounded-xl border p-4">
                                    <div>
                                        <div className="text-xs text-muted-foreground">
                                            Sewa Bulanan
                                        </div>
                                        <div className="mt-0.5 font-semibold tabular-nums">
                                            {formatRupiah(lease.monthly_rent)}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-xs text-muted-foreground">
                                            Deposit Dibayar
                                        </div>
                                        <div className="mt-0.5 font-semibold tabular-nums">
                                            {formatRupiah(lease.deposit_paid)} /{' '}
                                            {formatRupiah(lease.deposit_amount)}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-xs text-muted-foreground">
                                            Potongan Deposit
                                        </div>
                                        <div className="mt-0.5 font-medium tabular-nums">
                                            {formatRupiah(
                                                lease.deposit_deduction,
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-xs text-muted-foreground">
                                            Deposit Dikembalikan
                                        </div>
                                        <div className="mt-0.5 font-medium tabular-nums">
                                            {formatRupiah(
                                                lease.deposit_refunded,
                                            )}
                                        </div>
                                    </div>
                                </div>
                                {lease.deposit_notes && (
                                    <p className="text-xs text-muted-foreground">
                                        Catatan deposit: {lease.deposit_notes}
                                    </p>
                                )}
                            </div>

                            {lease.check_in_inventory_snapshot &&
                                lease.check_in_inventory_snapshot.length >
                                    0 && (
                                    <div className="space-y-2">
                                        <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                            Snapshot Inventaris Check-in
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                            {lease.check_in_inventory_snapshot.map(
                                                (inv, idx) => (
                                                    <Badge
                                                        key={`${inv.item_name}-${idx}`}
                                                        variant="secondary"
                                                    >
                                                        {inv.item_name} (
                                                        {inv.quantity})
                                                    </Badge>
                                                ),
                                            )}
                                        </div>
                                    </div>
                                )}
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
