import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function Drawer({ open, onClose, title, children, footer }: DrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onClose}
          />
          <motion.aside
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-80 max-w-[85vw] bg-white dark:bg-zinc-900 text-stone-900 dark:text-stone-100 h-full p-6 flex flex-col justify-between overflow-y-auto shadow-2xl border-e border-stone-200 dark:border-zinc-800"
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-stone-200 dark:border-zinc-800 pb-4">
                <span className="font-display text-lg font-semibold truncate">{title}</span>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-md hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
                  aria-label="Close drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {children}
            </div>
            {footer && (
              <div className="border-t border-stone-200 dark:border-zinc-800 pt-4 space-y-3">
                {footer}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
