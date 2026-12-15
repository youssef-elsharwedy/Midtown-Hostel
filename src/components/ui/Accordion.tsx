import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface AccordionItem {
  id: string;
  question: string;
  answer: string;
  meta?: string;
}

interface AccordionProps {
  items: AccordionItem[];
  defaultOpenId?: string;
  className?: string;
}

export function Accordion({ items, defaultOpenId, className = '' }: AccordionProps) {
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? items[0]?.id ?? null);

  return (
    <div
      className={`divide-y divide-stone-200 dark:divide-zinc-800 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden ${className}`}
    >
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : item.id)}
              aria-expanded={isOpen}
              className="w-full px-5 py-4 flex items-center justify-between gap-4 text-start hover:bg-stone-50 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                {item.meta && (
                  <span className="block text-[11px] font-medium text-amber-800 dark:text-amber-400 mb-0.5">
                    {item.meta}
                  </span>
                )}
                <span className="text-sm sm:text-base font-semibold text-stone-900 dark:text-stone-100">
                  {item.question}
                </span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-stone-500 shrink-0 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-amber-700 dark:text-amber-400' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-5 pb-5 pt-1 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
