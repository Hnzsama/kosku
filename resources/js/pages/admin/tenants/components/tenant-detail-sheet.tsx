import { Users } from 'lucide-react';
import TenantController from '@/actions/App/Http/Controllers/Admin/TenantController';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import type { TenantItem } from '../types';

export function TenantDetailSheet({
    tenant,
    onClose,
}: {
    tenant: TenantItem | null;
    onClose: () => void;
}) {
    return (
        <Sheet
            open={tenant !== null}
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
                                <Users className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>{tenant?.user.name}</SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    {tenant?.user.email} •{' '}
                                    {tenant?.user.phone ?? '-'}
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    {tenant && (
                        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm">
                            <div className="grid grid-cols-2 gap-4 rounded-xl border bg-muted/20 p-4">
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        NIK
                                    </div>
                                    <div className="mt-0.5 font-medium tabular-nums">
                                        {tenant.nik ?? '-'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Pekerjaan
                                    </div>
                                    <div className="mt-0.5 font-medium">
                                        {tenant.occupation ?? '-'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        Kontak Darurat
                                    </div>
                                    <div className="mt-0.5 font-medium">
                                        {tenant.emergency_contact_name ?? '-'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        No. HP Darurat
                                    </div>
                                    <div className="mt-0.5 font-medium tabular-nums">
                                        {tenant.emergency_contact_phone ?? '-'}
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Dokumen KTP (Private Storage)
                                </div>
                                {tenant.id_card_path ? (
                                    <div className="overflow-hidden rounded-xl border bg-muted/20">
                                        <img
                                            src={
                                                TenantController.idCard(
                                                    tenant.id,
                                                ).url
                                            }
                                            alt={`KTP ${tenant.user.name}`}
                                            className="max-h-64 w-full object-contain"
                                        />
                                    </div>
                                ) : (
                                    <p className="text-xs text-muted-foreground">
                                        Foto KTP belum diunggah.
                                    </p>
                                )}
                            </div>

                            {tenant.notes && (
                                <div className="space-y-1">
                                    <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                        Catatan
                                    </div>
                                    <p className="text-muted-foreground">
                                        {tenant.notes}
                                    </p>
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
