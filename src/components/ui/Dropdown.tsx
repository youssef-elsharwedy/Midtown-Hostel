import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export interface DropdownOption<T extends string | number = string> {
  value: T;
  label: string;
  hint?: string;
}

interface DropdownProps<T extends string | number = string> {
  options: Array<DropdownOption<T>>;
  value: T;
  onChange: (value: T) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  size?: 'sm' | 'md';
  align?: 'start' | 'end';
  ariaLabel?: string;
  className?: string;
  buttonClassName?: string;
}

export function Dropdown<T extends string | number = string>({
  options,
  value,
  onChange,
  placeholder = 'Select...',
  icon,
  disabled = false,
  size = 'md',
  align = 'start',
  ariaLabel,
  className = '',
  buttonClassName = '',
}: DropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlighted((prev) => (prev + 1) % Math.max(1, options.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlighted((prev) => (prev <= 0 ? options.length - 1 : prev - 1));
      } else if (e.key === 'Enter' && highlighted >= 0 && options[highlighted]) {
        e.preventDefault();
        onChange(options[highlighted].value);
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, highlighted, options, onChange]);

  const sizeClasses =
    size === 'sm' ? 'h-8 px-2.5 text-xs gap-1.5' : 'h-10 px-3 text-sm gap-2';

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => {
          if (disabled) return;
          setHighlighted(selectedIndex >= 0 ? selectedIndex : 0);
          setOpen((prev) => !prev);
        }}
        className={`w-full flex items-center justify-between rounded-md border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-stone-900 dark:text-stone-100 hover:border-stone-400 dark:hover:border-zinc-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer ${sizeClasses} ${buttonClassName}`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {icon && <span className="text-stone-500 dark:text-stone-400 shrink-0">{icon}</span>}
          <span className="truncate font-medium">{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-stone-500 dark:text-stone-400 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listId}
            role="listbox"
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className={`absolute z-50 mt-1.5 min-w-full w-max max-w-[280px] max-h-64 overflow-y-auto rounded-lg border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl py-1 ${
              align === 'end' ? 'end-0' : 'start-0'
            }`}
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlighted;
              return (
                <li key={String(opt.value)} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onMouseEnter={() => setHighlighted(idx)}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-start flex items-center justify-between gap-3 text-xs sm:text-sm transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-amber-700/10 dark:bg-amber-500/15 text-amber-900 dark:text-amber-300 font-semibold'
                        : isHighlighted
                          ? 'bg-stone-100 dark:bg-zinc-800 text-stone-900 dark:text-stone-100'
                          : 'text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{opt.label}</span>
                      {opt.hint && (
                        <span className="block text-[11px] text-stone-500 dark:text-stone-400 truncate">
                          {opt.hint}
                        </span>
                      )}
                    </span>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                    )}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
