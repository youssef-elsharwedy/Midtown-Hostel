import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-2xl',
  children,
}: ModalProps) {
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
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className={`bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-xl w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto shadow-2xl`}
          >
            {title && (
              <div className="sticky top-0 z-10 bg-white/95 dark:bg-zinc-900/95 backdrop-blur px-6 py-4 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-stone-900 dark:text-stone-100 truncate">
                    {title}
                  </h3>
                  {subtitle && (
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums truncate">
                      {subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-md hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-600 dark:text-stone-400 shrink-0 cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}
            <div className="p-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
