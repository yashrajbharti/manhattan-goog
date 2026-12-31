import React, { useState } from 'react';
import { enUS, uk } from 'date-fns/locale';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface DatePickerFieldProps {
  value: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  ariaLabel: string;
  dateLocale: 'en-US' | 'uk-UA';
  id?: string;
  placeholder: string;
  compact?: boolean;
  className?: string;
}

function parseIsoDate(iso: string): Date | undefined {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(iso: string, dateLocale: 'en-US' | 'uk-UA'): string {
  const date = parseIsoDate(iso);
  if (!date) return iso;
  return date.toLocaleDateString(dateLocale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const DatePickerField: React.FC<DatePickerFieldProps> = ({
  value,
  onChange,
  ariaLabel,
  dateLocale,
  id,
  placeholder,
  compact = false,
  className,
}) => {
  const [open, setOpen] = useState(false);
  const selected = parseIsoDate(value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            id={id}
            type="button"
            aria-label={ariaLabel}
            className={cn(
              'inline-flex items-center gap-1.5 text-left font-mono tabular-nums outline-none transition-[transform,box-shadow,background-color,border-color] duration-100 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20',
              compact
                ? 'h-7 w-full rounded-lg border-2 border-border bg-card px-2 text-[11px] font-semibold text-foreground hover:bg-muted/60'
                : 'h-10 w-full rounded-xl border-2 border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground shadow-[0_3px_0_var(--surface-ledge)] hover:bg-muted/60 active:translate-y-[2px] active:shadow-[0_1px_0_var(--surface-ledge)] dark:bg-card dark:hover:bg-muted/70',
              className
            )}
          />
        }
      >
        <CalendarIcon
          className="h-3.5 w-3.5 shrink-0 text-current"
          aria-hidden="true"
        />
        <span className="truncate">
          {value ? formatDisplayDate(value, dateLocale) : placeholder}
        </span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto rounded-2xl border-2 border-border bg-popover p-0 shadow-[0_5px_0_var(--surface-ledge)]">
        <Calendar
          mode="single"
          locale={dateLocale === 'uk-UA' ? uk : enUS}
          selected={selected}
          defaultMonth={selected}
          onSelect={(date) => {
            if (date) {
              onChange(toIsoDate(date));
              setOpen(false);
            }
          }}
        />
      </PopoverContent>
    </Popover>
  );
};
