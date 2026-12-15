import { useApp } from '../../contexts/AppContext.tsx';
import { pickLocalized } from '../../i18n/translations.ts';
import { openCookiePreferencesDrawer } from '../shared/CookieConsentBanner.tsx';

export function PublicFooter() {
  const { t, locale, settings, setPublicPage, setPortal } = useApp();

  return (
    <footer className="no-print border-t border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
        <div className="space-y-3">
          <h3 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-100">
            {settings?.brandName ?? 'Midtown Suites Cairo'}
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
            {settings ? pickLocalized(settings.address, locale) : '14 Qasr El Nil St, Downtown Cairo'}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
            Check-in {settings?.checkInTime ?? '15:00'} · Check-out {settings?.checkOutTime ?? '11:00'}
          </p>
        </div>

        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100">
            {t.nav.home}
          </h4>
          <ul className="space-y-2 text-xs text-stone-600 dark:text-stone-400">
            <li>
              <button type="button" onClick={() => setPublicPage('rooms')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer">
                {t.nav.rooms}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => setPublicPage('dining')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer">
                {t.nav.dining}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => setPublicPage('explore')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer">
                {t.nav.explore}
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100">
            {t.nav.help}
          </h4>
          <ul className="space-y-2 text-xs text-stone-600 dark:text-stone-400">
            <li>
              <button type="button" onClick={() => setPublicPage('help')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer">
                {t.nav.help}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => setPublicPage('policies')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer">
                {t.nav.policies}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => setPublicPage('contact')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer">
                {t.nav.contact}
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100">
            {t.portals.guestPortal}
          </h4>
          <ul className="space-y-2 text-xs text-stone-600 dark:text-stone-400 tabular-nums">
            <li>
              <button type="button" onClick={() => setPortal('guest')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer">
                {t.portals.guestPortal}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => setPortal('admin')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer">
                {t.portals.adminDashboard}
              </button>
            </li>
            <li>{settings?.contactEmail}</li>
            <li>{settings?.contactPhone}</li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-6 border-t border-stone-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500 dark:text-stone-400">
        <span>
          © {new Date().getFullYear()} {settings?.brandName ?? 'Midtown Suites Cairo'}
        </span>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={openCookiePreferencesDrawer}
            className="hover:text-amber-700 dark:hover:text-amber-400 underline underline-offset-4 cursor-pointer"
          >
            {t.cookies.manageLink}
          </button>
          <span>Downtown Cairo · 24-Hour Concierge</span>
        </div>
      </div>
    </footer>
  );
}
