import { useForm } from '@inertiajs/react';
import { Wrench } from 'lucide-react';
import { useEffect } from 'react';
import TicketController from '@/actions/App/Http/Controllers/Admin/TicketController';
import { StatusBadge } from '@/components/kosku/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { formatDate, formatRupiah } from '@/lib/format';
import type {
    StaffOption,
    TicketItem,
    TicketPriorityValue,
    TicketStatusValue,
} from '../types';
import { TICKET_CATEGORY_LABELS } from '../types';

export function TicketDetailSheet({
    ticket,
    staffUsers,
    onClose,
}: {
    ticket: TicketItem | null;
    staffUsers: StaffOption[];
    onClose: () => void;
}) {
    const form = useForm<{
        status: TicketStatusValue;
        priority: TicketPriorityValue;
        assigned_to: string;
        resolution_notes: string;
    }>({
        status: 'open',
        priority: 'medium',
        assigned_to: 'unassigned',
        resolution_notes: '',
    });

    useEffect(() => {
        if (!ticket) {
            return;
        }
        form.setData({
            status: ticket.status,
            priority: ticket.priority,
            assigned_to: ticket.assigned_to
                ? String(ticket.assigned_to)
                : 'unassigned',
            resolution_notes: ticket.resolution_notes ?? '',
        });
        form.clearErrors();
    }, [ticket]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!ticket) {
            return;
        }

        form.transform((data) => ({
            ...data,
            assigned_to:
                data.assigned_to === 'unassigned'
                    ? null
                    : Number(data.assigned_to),
        }));
        form.submit(TicketController.update(ticket.id), {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    return (
        <Sheet
            open={ticket !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <SheetContent className="w-full gap-0 p-0 sm:max-w-lg">
                <form
                    onSubmit={handleSubmit}
                    className="flex h-full flex-col overflow-hidden"
                >
                    <SheetHeader className="border-b px-6 py-5">
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Wrench className="size-4" />
                            </div>
                            <div>
                                <SheetTitle className="font-mono">
                                    {ticket?.ticket_number}
                                </SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    Kamar {ticket?.room.code} •{' '}
                                    {ticket?.tenant.user.name}
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    {ticket && (
                        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm">
                            <div className="flex items-center justify-between">
                                <Badge variant="outline">
                                    {TICKET_CATEGORY_LABELS[ticket.category]}
                                </Badge>
                                <StatusBadge
                                    domain="ticket"
                                    status={ticket.status}
                                />
                            </div>

                            <div className="space-y-1.5 rounded-xl border bg-muted/20 p-4">
                                <div className="font-semibold">
                                    {ticket.title}
                                </div>
                                <p className="whitespace-pre-line text-muted-foreground">
                                    {ticket.description}
                                </p>
                            </div>

                            {ticket.attachment_paths &&
                                ticket.attachment_paths.length > 0 && (
                                    <div className="space-y-2">
                                        <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                            Lampiran Foto
                                        </div>
                                        <div className="grid grid-cols-3 gap-2">
                                            {ticket.attachment_paths.map(
                                                (_, idx) => (
                                                    <a
                                                        key={idx}
                                                        href={
                                                            TicketController.attachment(
                                                                {
                                                                    ticket: ticket.id,
                                                                    index: idx,
                                                                },
                                                            ).url
                                                        }
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="overflow-hidden rounded-lg border bg-muted/20"
                                                    >
                                                        <img
                                                            src={
                                                                TicketController.attachment(
                                                                    {
                                                                        ticket: ticket.id,
                                                                        index: idx,
                                                                    },
                                                                ).url
                                                            }
                                                            alt={`Lampiran ${idx + 1}`}
                                                            className="h-24 w-full object-cover"
                                                        />
                                                    </a>
                                                ),
                                            )}
                                        </div>
                                    </div>
                                )}

                            {ticket.expenses.length > 0 && (
                                <div className="space-y-2">
                                    <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                        Biaya Perbaikan Terkait
                                    </div>
                                    <div className="space-y-1.5">
                                        {ticket.expenses.map((exp) => (
                                            <div
                                                key={exp.id}
                                                className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                                            >
                                                <span>
                                                    {exp.title} (
                                                    {formatDate(
                                                        exp.expense_date,
                                                    )}
                                                    )
                                                </span>
                                                <span className="font-semibold tabular-nums">
                                                    {formatRupiah(exp.amount)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <Separator />

                            <div className="space-y-4">
                                <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Tindak Lanjut
                                </div>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label>Status Tiket</Label>
                                        <Select
                                            value={form.data.status}
                                            onValueChange={(val) =>
                                                form.setData(
                                                    'status',
                                                    val as TicketStatusValue,
                                                )
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="open">
                                                    Terbuka
                                                </SelectItem>
                                                <SelectItem value="in_progress">
                                                    Diproses
                                                </SelectItem>
                                                <SelectItem value="resolved">
                                                    Selesai
                                                </SelectItem>
                                                <SelectItem value="closed">
                                                    Ditutup
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="grid gap-2">
                                        <Label>Prioritas</Label>
                                        <Select
                                            value={form.data.priority}
                                            onValueChange={(val) =>
                                                form.setData(
                                                    'priority',
                                                    val as TicketPriorityValue,
                                                )
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="low">
                                                    Rendah
                                                </SelectItem>
                                                <SelectItem value="medium">
                                                    Sedang
                                                </SelectItem>
                                                <SelectItem value="high">
                                                    Tinggi
                                                </SelectItem>
                                                <SelectItem value="urgent">
                                                    Darurat
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="grid gap-2">
                                    <Label>Penanggung Jawab (Staff)</Label>
                                    <Select
                                        value={form.data.assigned_to}
                                        onValueChange={(val) =>
                                            form.setData('assigned_to', val)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="unassigned">
                                                Belum ditugaskan
                                            </SelectItem>
                                            {staffUsers.map((staff) => (
                                                <SelectItem
                                                    key={staff.id}
                                                    value={String(staff.id)}
                                                >
                                                    {staff.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="ticket-resolution">
                                        Catatan Penanganan
                                    </Label>
                                    <Textarea
                                        id="ticket-resolution"
                                        value={form.data.resolution_notes}
                                        onChange={(e) =>
                                            form.setData(
                                                'resolution_notes',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: Teknisi sudah mencuci AC dan isi freon..."
                                        className="min-h-20 resize-none"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    <SheetFooter className="border-t bg-muted/20 px-6 py-4 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={form.processing}
                        >
                            Tutup
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Menyimpan...' : 'Simpan Update'}
                        </Button>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
}
