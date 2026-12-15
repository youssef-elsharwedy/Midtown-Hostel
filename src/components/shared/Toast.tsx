import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../contexts/AppContext.tsx';

export function ToastViewport() {
  const { toasts, dismissToast } = useApp();

  return (
    <div className="fixed bottom-4 end-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((item) => {
          const toneStyle =
            item.tone === 'success'
              ? 'border-emerald-700/40 bg-white dark:bg-zinc-900 text-emerald-900 dark:text-emerald-200'
              : item.tone === 'error'
                ? 'border-red-700/40 bg-white dark:bg-zinc-900 text-red-900 dark:text-red-200'
                : 'border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-stone-900 dark:text-stone-100';

          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-lg border shadow-lg text-sm ${toneStyle}`}
            >
              <span>{item.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                className="p-1 opacity-60 hover:opacity-100 transition-opacity"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
