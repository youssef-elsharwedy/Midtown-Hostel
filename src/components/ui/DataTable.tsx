import React from 'react';
import { SurfaceCard } from './Surface.tsx';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'start' | 'end';
  className?: string;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Array<DataTableColumn<T>>;
  rows: T[];
  rowKey: (row: T) => string | number;
  emptyMessage?: string;
  compact?: boolean;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  emptyMessage = 'No records available.',
  compact = false,
}: DataTableProps<T>) {
  return (
    <SurfaceCard className="overflow-x-auto">
      <table className="w-full text-xs sm:text-sm text-start">
        <thead className="border-b border-stone-200 dark:border-zinc-800 text-xs text-stone-500 dark:text-stone-400 bg-stone-50/70 dark:bg-zinc-950/40">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={`py-2.5 px-4 font-medium whitespace-nowrap ${
                  col.align === 'end' ? 'text-end' : 'text-start'
                } ${col.className ?? ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100 dark:divide-zinc-800 tabular-nums">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="py-8 px-4 text-center text-xs text-stone-500">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={rowKey(row)}
                className={`${
                  compact ? 'h-10' : 'h-12'
                } hover:bg-stone-50 dark:hover:bg-zinc-800/40 transition-colors`}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-2 ${
                      col.align === 'end' ? 'text-end' : 'text-start'
                    } ${col.className ?? ''}`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </SurfaceCard>
  );
}
