import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export interface LightboxSlide {
  url: string;
  caption: string;
}

interface LightboxProps {
  slides: LightboxSlide[];
  activeIndex: number | null;
  onChangeIndex: (index: number | null) => void;
}

export function Lightbox({ slides, activeIndex, onChangeIndex }: LightboxProps) {
  const isOpen = activeIndex !== null && slides[activeIndex] !== undefined;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChangeIndex(null);
      if (e.key === 'ArrowRight') onChangeIndex((activeIndex + 1) % slides.length);
      if (e.key === 'ArrowLeft') onChangeIndex((activeIndex - 1 + slides.length) % slides.length);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, activeIndex, slides.length, onChangeIndex]);

  const current = isOpen && activeIndex !== null ? slides[activeIndex] : null;

  return (
    <AnimatePresence>
      {isOpen && current && activeIndex !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4"
          onClick={() => onChangeIndex(null)}
        >
          <div className="absolute top-4 inset-x-4 flex items-center justify-between text-white/90 text-xs tabular-nums">
            <span>
              {activeIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={() => onChangeIndex(null)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
              aria-label="Close lightbox"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="relative max-w-5xl w-full flex items-center justify-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {slides.length > 1 && (
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex - 1 + slides.length) % slides.length)}
                className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white shrink-0 cursor-pointer"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <img
              src={current.url}
              alt={current.caption}
              referrerPolicy="no-referrer"
              className="max-h-[78vh] w-auto max-w-full rounded-lg object-contain"
            />

            {slides.length > 1 && (
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex + 1) % slides.length)}
                className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white shrink-0 cursor-pointer"
                aria-label="Next image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {current.caption && (
            <p className="mt-4 text-xs sm:text-sm text-stone-200 text-center max-w-2xl">
              {current.caption}
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
