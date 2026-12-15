import { useEffect, useState } from 'react';
import { Cookie, Lock, SlidersHorizontal } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../contexts/AppContext.tsx';
import { Button, Drawer } from '../ui/index.ts';

export interface CookiePreferences {
  version: number;
  essential: true;
  preferences: boolean;
  mapsExperience: boolean;
  analytics: boolean;
  updatedAt: string;
}

const STORAGE_KEY = 'msc_cookie_consent';
const OPEN_EVENT = 'msc-open-cookie-drawer';

export function openCookiePreferencesDrawer() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_EVENT));
  }
}

function readStoredConsent(): CookiePreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookiePreferences>;
    if (typeof parsed.preferences !== 'boolean') return null;
    return {
      version: 1,
      essential: true,
      preferences: Boolean(parsed.preferences),
      mapsExperience: Boolean(parsed.mapsExperience ?? true),
      analytics: Boolean(parsed.analytics),
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

interface SwitchRowProps {
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  lockedLabel?: string;
  onToggle?: () => void;
}

function CookieToggleRow({
  title,
  description,
  checked,
  disabled = false,
  lockedLabel,
  onToggle,
}: SwitchRowProps) {
  return (
    <div className="p-3.5 rounded-lg border border-stone-200 dark:border-zinc-800 bg-stone-50/80 dark:bg-zinc-950/60 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
            {disabled && <Lock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />}
            <span>{title}</span>
          </p>
          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            {description}
          </p>
        </div>

        {disabled ? (
          <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0 pt-0.5">
            {lockedLabel}
          </span>
        ) : (
          <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={title}
            onClick={onToggle}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-md border transition-colors cursor-pointer ${
              checked
                ? 'bg-amber-700 border-amber-700 dark:bg-amber-600 dark:border-amber-600'
                : 'bg-stone-200 border-stone-300 dark:bg-zinc-800 dark:border-zinc-700'
            }`}
          >
            <motion.span
              layout
              transition={{ type: 'spring', stiffness: 480, damping: 32 }}
              className={`inline-block h-4 w-4 rounded-sm bg-white shadow-sm ${
                checked ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-1 rtl:-translate-x-1'
              }`}
            />
          </button>
        )}
      </div>
    </div>
  );
}

export function CookieConsentBanner() {
  const { t, locale, notify } = useApp();
  const [savedConsent, setSavedConsent] = useState<CookiePreferences | null>(() =>
    readStoredConsent(),
  );
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [draft, setDraft] = useState({
    preferences: savedConsent?.preferences ?? true,
    mapsExperience: savedConsent?.mapsExperience ?? true,
    analytics: savedConsent?.analytics ?? false,
  });

  useEffect(() => {
    const onOpen = () => {
      const current = readStoredConsent();
      if (current) {
        setDraft({
          preferences: current.preferences,
          mapsExperience: current.mapsExperience,
          analytics: current.analytics,
        });
      }
      setDrawerOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  const persistConsent = (next: Omit<CookiePreferences, 'version' | 'essential' | 'updatedAt'>) => {
    const record: CookiePreferences = {
      version: 1,
      essential: true,
      preferences: next.preferences,
      mapsExperience: next.mapsExperience,
      analytics: next.analytics,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    setSavedConsent(record);
    setDraft({
      preferences: record.preferences,
      mapsExperience: record.mapsExperience,
      analytics: record.analytics,
    });
    setDrawerOpen(false);
    notify(
      locale === 'ar' ? 'تم حفظ تفضيلات الخصوصية' : 'Privacy preferences saved',
      'success',
    );
  };

  return (
    <>
      <AnimatePresence>
        {!savedConsent && !drawerOpen && (
          <div className="fixed bottom-4 inset-x-0 z-40 flex justify-center px-4 pointer-events-none">
            <motion.section
              role="dialog"
              aria-label={t.cookies.title}
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto w-full max-w-3xl rounded-xl border border-stone-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md shadow-2xl p-5 sm:p-6"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-stone-100">
                    <Cookie className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                    <span>{t.cookies.title}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                    {t.cookies.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDrawerOpen(true)}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{t.cookies.customize}</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      persistConsent({
                        preferences: false,
                        mapsExperience: true,
                        analytics: false,
                      })
                    }
                  >
                    {t.cookies.essentialOnly}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      persistConsent({
                        preferences: true,
                        mapsExperience: true,
                        analytics: true,
                      })
                    }
                  >
                    {t.cookies.acceptAll}
                  </Button>
                </div>
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={t.cookies.drawerTitle}
        footer={
          <div className="flex flex-col gap-2">
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => persistConsent(draft)}
            >
              {t.cookies.savePreferences}
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() =>
                persistConsent({
                  preferences: true,
                  mapsExperience: true,
                  analytics: true,
                })
              }
            >
              {t.cookies.acceptAll}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            {t.cookies.summary}
          </p>

          <CookieToggleRow
            title={t.cookies.categories.essentialTitle}
            description={t.cookies.categories.essentialDesc}
            checked
            disabled
            lockedLabel={t.cookies.alwaysActive}
          />

          <CookieToggleRow
            title={t.cookies.categories.preferencesTitle}
            description={t.cookies.categories.preferencesDesc}
            checked={draft.preferences}
            onToggle={() =>
              setDraft((prev) => ({ ...prev, preferences: !prev.preferences }))
            }
          />

          <CookieToggleRow
            title={t.cookies.categories.mapsTitle}
            description={t.cookies.categories.mapsDesc}
            checked={draft.mapsExperience}
            onToggle={() =>
              setDraft((prev) => ({ ...prev, mapsExperience: !prev.mapsExperience }))
            }
          />

          <CookieToggleRow
            title={t.cookies.categories.analyticsTitle}
            description={t.cookies.categories.analyticsDesc}
            checked={draft.analytics}
            onToggle={() =>
              setDraft((prev) => ({ ...prev, analytics: !prev.analytics }))
            }
          />
        </div>
      </Drawer>
    </>
  );
}
