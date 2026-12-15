import React from 'react';

export function SurfaceCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 ${className}`}
    >
      {children}
    </div>
  );
}

export function EmptyState({
  message,
  action,
}: {
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <SurfaceCard className="p-8 text-center space-y-4">
      <p className="text-sm text-stone-600 dark:text-stone-400">{message}</p>
      {action && <div className="flex justify-center">{action}</div>}
    </SurfaceCard>
  );
}

export function StatCard({
  label,
  value,
  hint,
  accent = false,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <SurfaceCard className="p-5">
      <span className="text-xs text-stone-500 dark:text-stone-400">{label}</span>
      <p
        className={`mt-2 text-3xl font-semibold tabular-nums ${
          accent ? 'text-amber-800 dark:text-amber-400' : ''
        }`}
      >
        {value}
      </p>
      {hint && <span className="text-xs text-stone-500 tabular-nums">{hint}</span>}
    </SurfaceCard>
  );
}

export function StatusText({
  status,
}: {
  status: string;
}) {
  const normalized = status.toUpperCase();
  const color =
    normalized === 'CONFIRMED' ||
    normalized === 'APPROVED' ||
    normalized === 'AVAILABLE' ||
    normalized === 'PAID' ||
    normalized === 'RESOLVED' ||
    normalized === 'ACTIVE'
      ? 'text-emerald-700 dark:text-emerald-400'
      : normalized === 'CANCELLED' ||
          normalized === 'REJECTED' ||
          normalized === 'OUT_OF_SERVICE' ||
          normalized === 'FAILED' ||
          normalized === 'INACTIVE'
        ? 'text-red-700 dark:text-red-400'
        : normalized === 'PENDING' ||
            normalized === 'MAINTENANCE' ||
            normalized === 'NEW' ||
            normalized === 'IN_PROGRESS'
          ? 'text-amber-700 dark:text-amber-400'
          : 'text-stone-600 dark:text-stone-400';

  return <span className={`text-xs font-semibold tracking-wide ${color}`}>{status}</span>;
}
