import { useState } from 'react';
import { Download, Smartphone, WifiOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../contexts/AppContext.tsx';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall.ts';
import { Button, Modal } from '../ui/index.ts';

export function PWAInstallButton({ fullWidth = false }: { fullWidth?: boolean }) {
  const { t } = useApp();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <Button
        variant="outline"
        size="sm"
        className={fullWidth ? 'w-full' : undefined}
        onClick={() => void install()}
      >
        <Download className="w-3.5 h-3.5" />
        <span>{t.pwa.installApp}</span>
      </Button>
    );
  }

  if (isIOS) {
    return (
      <>
        <Button
          variant="outline"
          size="sm"
          className={fullWidth ? 'w-full' : undefined}
          onClick={() => setShowIOSGuide(true)}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>{t.pwa.installIos}</span>
        </Button>

        <Modal
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title={t.pwa.iosTitle}
          maxWidthClass="max-w-sm"
        >
          <div className="space-y-4 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
            <p>{t.pwa.iosStep1}</p>
            <p>{t.pwa.iosStep2}</p>
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => setShowIOSGuide(false)}
            >
              {t.common.close}
            </Button>
          </div>
        </Modal>
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const { t } = useApp();
  const isOnline = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.2 }}
          role="status"
          aria-live="polite"
          className="fixed bottom-4 start-4 z-50 flex items-center gap-2 rounded-lg border border-amber-600/40 bg-zinc-900 text-amber-100 dark:bg-amber-950 dark:text-amber-100 px-3.5 py-2 text-xs font-medium shadow-xl"
        >
          <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>{t.pwa.offlineBanner}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
