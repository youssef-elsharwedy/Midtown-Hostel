import React from 'react';

interface FieldProps {
  label?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function Field({ label, icon, children, className = '' }: FieldProps) {
  return (
    <label className={`block ${className}`}>
      {label && (
        <span className="flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
          {icon}
          <span>{label}</span>
        </span>
      )}
      {children}
    </label>
  );
}

const INPUT_BASE =
  'w-full rounded-md border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-600/40 focus:border-amber-700 dark:focus:border-amber-500 transition-colors';

export function Input({
  className = '',
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${INPUT_BASE} h-10 px-3 text-sm ${className}`} {...props} />;
}

export function Textarea({
  className = '',
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${INPUT_BASE} p-3 text-sm ${className}`} {...props} />;
}
