import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { LocaleCode } from '../../types/hotel.ts';

interface DatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  minDate?: string;
  rangeStart?: string;
  rangeEnd?: string;
  locale?: LocaleCode;
  placeholder?: string;
  ariaLabel?: string;
  size?: 'sm' | 'md';
  align?: 'start' | 'end';
  className?: string;
}

function parseIso(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function toIso(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function DatePicker({
  value,
  onChange,
  minDate,
  rangeStart,
  rangeEnd,
  locale = 'en',
  placeholder = 'YYYY-MM-DD',
  ariaLabel,
  size = 'md',
  align = 'start',
  className = '',
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const initialDate = useMemo(() => parseIso(value) ?? new Date(), [value]);
  const [viewYear, setViewYear] = useState(() => initialDate.getUTCFullYear());
  const [viewMonth, setViewMonth] = useState(() => initialDate.getUTCMonth());

  useEffect(() => {
    const parsed = parseIso(value);
    if (parsed) {
      setViewYear(parsed.getUTCFullYear());
      setViewMonth(parsed.getUTCMonth());
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const intlLocale = locale === 'ar' ? 'ar-EG' : locale;

  const weekdayLabels = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(intlLocale, { weekday: 'short', timeZone: 'UTC' });
    // Start Sunday (2023-01-01 was Sunday)
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(Date.UTC(2023, 0, 1 + i))));
  }, [intlLocale]);

  const monthTitle = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(intlLocale, {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
    return fmt.format(new Date(Date.UTC(viewYear, viewMonth, 1)));
  }, [intlLocale, viewYear, viewMonth]);

  const formattedDisplay = useMemo(() => {
    const d = parseIso(value);
    if (!d) return placeholder;
    return new Intl.DateTimeFormat(intlLocale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(d);
  }, [value, intlLocale, placeholder]);

  const cells = useMemo(() => {
    const firstDayOfMonth = new Date(Date.UTC(viewYear, viewMonth, 1));
    const startWeekday = firstDayOfMonth.getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();

    const grid: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < startWeekday; i += 1) {
      grid.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = toIso(new Date(Date.UTC(viewYear, viewMonth, day)));
      grid.push({ iso, day });
    }
    return grid;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const next = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(next.getUTCFullYear());
    setViewMonth(next.getUTCMonth());
  };

  const todayIso = toIso(new Date());
  const isRtl = locale === 'ar';
  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  const sizeClasses = size === 'sm' ? 'h-9 px-2.5 text-xs' : 'h-10 px-3 text-sm';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between gap-2 rounded-md border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-stone-100 hover:border-stone-400 dark:hover:border-zinc-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 transition-colors cursor-pointer ${sizeClasses}`}
      >
        <span className="flex items-center gap-2 truncate tabular-nums">
          <Calendar className="w-4 h-4 text-stone-500 dark:text-stone-400 shrink-0" />
          <span className="truncate font-medium">{formattedDisplay}</span>
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className={`absolute z-50 mt-1.5 w-72 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl p-3.5 ${
              align === 'end' ? 'end-0' : 'start-0'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="p-1.5 rounded-md hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-700 dark:text-stone-300 cursor-pointer"
                aria-label="Previous month"
              >
                <PrevIcon className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {monthTitle}
              </span>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="p-1.5 rounded-md hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-700 dark:text-stone-300 cursor-pointer"
                aria-label="Next month"
              >
                <NextIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-1.5 text-center text-[11px] font-medium text-stone-500 dark:text-stone-400">
              {weekdayLabels.map((lbl, i) => (
                <div key={i} className="py-1 truncate">
                  {lbl}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center tabular-nums">
              {cells.map((cell, i) => {
                if (!cell) {
                  return <div key={`empty-${i}`} className="h-8" />;
                }
                const isDisabled = Boolean(minDate && cell.iso < minDate);
                const isSelected = cell.iso === value;
                const isInRange =
                  Boolean(rangeStart && rangeEnd && cell.iso > rangeStart && cell.iso < rangeEnd);
                const isEndpoint = cell.iso === rangeStart || cell.iso === rangeEnd;
                const isToday = cell.iso === todayIso;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => {
                      onChange(cell.iso);
                      setOpen(false);
                    }}
                    className={`h-8 rounded-md text-xs font-medium transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                      isSelected || isEndpoint
                        ? 'bg-amber-700 text-white font-semibold'
                        : isInRange
                          ? 'bg-amber-700/15 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200'
                          : isToday
                            ? 'border border-amber-700/60 text-amber-800 dark:text-amber-300 hover:bg-stone-100 dark:hover:bg-zinc-800'
                            : 'text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 pt-2.5 border-t border-stone-200 dark:border-zinc-800 flex items-center justify-between text-xs">
              <button
                type="button"
                disabled={Boolean(minDate && todayIso < minDate)}
                onClick={() => {
                  onChange(todayIso);
                  setOpen(false);
                }}
                className="text-amber-800 dark:text-amber-400 font-semibold hover:underline disabled:opacity-40 cursor-pointer"
              >
                {locale === 'ar' ? 'اليوم' : 'Today'}
              </button>
              <span className="font-mono-tabular text-[11px] text-stone-400">{value || placeholder}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
