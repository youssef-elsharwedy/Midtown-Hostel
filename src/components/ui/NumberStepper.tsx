import { Minus, Plus } from 'lucide-react';

interface NumberStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  prefix?: string;
  suffix?: string;
  size?: 'sm' | 'md';
  ariaLabel?: string;
  className?: string;
}

export function NumberStepper({
  value,
  onChange,
  min = 0,
  max = 100000,
  step = 1,
  prefix,
  suffix,
  size = 'md',
  ariaLabel,
  className = '',
}: NumberStepperProps) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const hClass = size === 'sm' ? 'h-8' : 'h-10';
  const btnWidth = size === 'sm' ? 'w-8' : 'w-9';

  return (
    <div
      className={`inline-flex items-center rounded-md border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 overflow-hidden ${hClass} ${className}`}
    >
      <button
        type="button"
        disabled={value <= min}
        onClick={() => onChange(clamp(value - step))}
        aria-label={`Decrease ${ariaLabel ?? 'value'}`}
        className={`${btnWidth} h-full flex items-center justify-center border-e border-stone-200 dark:border-zinc-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0`}
      >
        <Minus className="w-3.5 h-3.5" />
      </button>

      <div className="flex-1 flex items-center justify-center px-2 gap-1 min-w-[48px] tabular-nums">
        {prefix && (
          <span className="text-xs text-stone-500 dark:text-stone-400 select-none">{prefix}</span>
        )}
        <input
          type="text"
          inputMode="numeric"
          aria-label={ariaLabel}
          value={Number.isFinite(value) ? String(value) : ''}
          onChange={(e) => {
            const raw = e.target.value.replace(/[^\d.]/g, '');
            if (!raw) {
              onChange(min);
              return;
            }
            const parsed = Number(raw);
            if (!Number.isNaN(parsed)) {
              onChange(clamp(parsed));
            }
          }}
          className="w-full text-center bg-transparent text-xs sm:text-sm font-medium text-stone-900 dark:text-stone-100 focus:outline-none tabular-nums"
        />
        {suffix && (
          <span className="text-xs text-stone-500 dark:text-stone-400 select-none whitespace-nowrap">
            {suffix}
          </span>
        )}
      </div>

      <button
        type="button"
        disabled={value >= max}
        onClick={() => onChange(clamp(value + step))}
        aria-label={`Increase ${ariaLabel ?? 'value'}`}
        className={`${btnWidth} h-full flex items-center justify-center border-s border-stone-200 dark:border-zinc-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0`}
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
