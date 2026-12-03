import { FileImage } from 'lucide-react';
import ExpenseController from '@/actions/App/Http/Controllers/Admin/ExpenseController';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { formatDate, formatRupiah } from '@/lib/format';
import type { ExpenseItem } from '../types';

export function ExpenseReceiptSheet({
    expense,
    onClose,
}: {
    expense: ExpenseItem | null;
    onClose: () => void;
}) {
    return (
        <Sheet
            open={expense !== null}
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
                                <FileImage className="size-4" />
                            </div>
                            <div>
                                <SheetTitle>{expense?.title}</SheetTitle>
                                <SheetDescription className="mt-0.5">
                                    {formatDate(expense?.expense_date)} •{' '}
                                    {formatRupiah(expense?.amount)}
                                </SheetDescription>
                            </div>
                        </div>
                    </SheetHeader>

                    {expense && (
                        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                            {expense.receipt_path ? (
                                <div className="overflow-hidden rounded-xl border bg-muted/20">
                                    <img
                                        src={
                                            ExpenseController.receipt(
                                                expense.id,
                                            ).url
                                        }
                                        alt={`Nota ${expense.title}`}
                                        className="max-h-[420px] w-full object-contain"
                                    />
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    Tidak ada foto nota.
                                </p>
                            )}
                            {expense.notes && (
                                <p className="text-sm text-muted-foreground">
                                    Catatan: {expense.notes}
                                </p>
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
