import { format, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { CalendarIcon, X } from 'lucide-react';
import { useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export type DatePreset = 'all' | 'today' | 'week' | 'month' | 'year' | 'custom';

export type DateRangeValue = {
    date_preset?: DatePreset;
    date_from?: string;
    date_to?: string;
};

const PRESET_OPTIONS: { key: Exclude<DatePreset, 'custom'>; label: string }[] = [
    { key: 'all', label: 'Semua Waktu' },
    { key: 'today', label: 'Hari Ini' },
    { key: 'week', label: 'Minggu Ini' },
    { key: 'month', label: 'Bulan Ini' },
    { key: 'year', label: 'Tahun Ini' },
];

export function DateRangeFilter({
    value,
    onChange,
    className,
}: {
    value: DateRangeValue;
    onChange: (next: DateRangeValue) => void;
    className?: string;
}) {
    const [open, setOpen] = useState(false);

    const parsedRange: DateRange | undefined = value.date_from
        ? {
              from: parseISO(value.date_from),
              to: value.date_to ? parseISO(value.date_to) : undefined,
          }
        : undefined;

    const [draftRange, setDraftRange] = useState<DateRange | undefined>(
        parsedRange,
    );

    const activePreset = value.date_preset ?? 'all';

    const getDisplayLabel = (): string => {
        if (activePreset === 'custom' && value.date_from) {
            const fromLabel = format(parseISO(value.date_from), 'dd MMM yyyy', {
                locale: idLocale,
            });
            if (!value.date_to || value.date_to === value.date_from) {
                return fromLabel;
            }
            const toLabel = format(parseISO(value.date_to), 'dd MMM yyyy', {
                locale: idLocale,
            });
            return `${fromLabel} – ${toLabel}`;
        }

        return (
            PRESET_OPTIONS.find((item) => item.key === activePreset)?.label ??
            'Semua Waktu'
        );
    };

    const handlePresetClick = (preset: Exclude<DatePreset, 'custom'>) => {
        setDraftRange(undefined);
        onChange({
            date_preset: preset,
            date_from: undefined,
            date_to: undefined,
        });
        setOpen(false);
    };

    const handleApplyRange = () => {
        if (!draftRange?.from) {
            return;
        }
        const fromStr = format(draftRange.from, 'yyyy-MM-dd');
        const toStr = draftRange.to
            ? format(draftRange.to, 'yyyy-MM-dd')
            : fromStr;

        onChange({
            date_preset: 'custom',
            date_from: fromStr,
            date_to: toStr,
        });
        setOpen(false);
    };

    const hasActiveFilter = activePreset !== 'all';

    return (
        <Popover
            open={open}
            onOpenChange={(nextOpen) => {
                if (nextOpen) {
                    setDraftRange(parsedRange);
                }
                setOpen(nextOpen);
            }}
        >
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    className={cn(
                        'justify-start text-left font-normal',
                        !hasActiveFilter && 'text-muted-foreground',
                        className,
                    )}
                >
                    <CalendarIcon className="mr-2 size-4 shrink-0" />
                    <span className="truncate">{getDisplayLabel()}</span>
                    {hasActiveFilter && (
                        <span
                            role="button"
                            tabIndex={0}
                            className="ml-2 rounded-sm p-0.5 hover:bg-muted"
                            aria-label="Reset filter tanggal"
                            onClick={(e) => {
                                e.stopPropagation();
                                handlePresetClick('all');
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.stopPropagation();
                                    handlePresetClick('all');
                                }
                            }}
                        >
                            <X className="size-3.5" />
                        </span>
                    )}
                </Button>
            </PopoverTrigger>

            <PopoverContent className="w-auto p-0" align="end">
                <div className="flex flex-col sm:flex-row">
                    <div className="flex flex-col gap-1 border-b p-3 sm:w-36 sm:border-r sm:border-b-0">
                        <div className="px-2 pb-1 text-xs font-semibold text-muted-foreground">
                            Rentang Cepat
                        </div>
                        {PRESET_OPTIONS.map((preset) => (
                            <Button
                                key={preset.key}
                                type="button"
                                variant={
                                    activePreset === preset.key
                                        ? 'secondary'
                                        : 'ghost'
                                }
                                size="sm"
                                className="justify-start font-normal"
                                onClick={() => handlePresetClick(preset.key)}
                            >
                                {preset.label}
                            </Button>
                        ))}
                    </div>

                    <div className="flex flex-col">
                        <Calendar
                            mode="range"
                            selected={draftRange}
                            onSelect={setDraftRange}
                            numberOfMonths={1}
                        />
                        <div className="flex items-center justify-between gap-3 border-t px-3 py-2.5">
                            <span className="text-xs text-muted-foreground">
                                Pilih tanggal / rentang
                            </span>
                            <Button
                                type="button"
                                size="sm"
                                disabled={!draftRange?.from}
                                onClick={handleApplyRange}
                            >
                                Terapkan
                            </Button>
                        </div>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
