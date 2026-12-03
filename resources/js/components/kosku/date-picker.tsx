import { format, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { CalendarIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export function DatePicker({
    id,
    value,
    onChange,
    placeholder = 'Pilih tanggal',
    disabled = false,
    className,
}: {
    id?: string;
    value?: string | null;
    onChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
}) {
    const [open, setOpen] = useState(false);

    const selectedDate = value ? parseISO(value) : undefined;
    const isValidDate =
        selectedDate !== undefined && !Number.isNaN(selectedDate.getTime());

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    id={id}
                    type="button"
                    variant="outline"
                    disabled={disabled}
                    className={cn(
                        'w-full justify-start text-left font-normal',
                        !isValidDate && 'text-muted-foreground',
                        className,
                    )}
                >
                    <CalendarIcon className="mr-2 size-4 shrink-0" />
                    {isValidDate
                        ? format(selectedDate, 'dd MMM yyyy', {
                              locale: idLocale,
                          })
                        : placeholder}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    mode="single"
                    selected={isValidDate ? selectedDate : undefined}
                    onSelect={(date) => {
                        if (date) {
                            onChange(format(date, 'yyyy-MM-dd'));
                            setOpen(false);
                        }
                    }}
                    defaultMonth={isValidDate ? selectedDate : undefined}
                />
            </PopoverContent>
        </Popover>
    );
}
