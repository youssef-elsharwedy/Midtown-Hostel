import { Globe, Menu, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../contexts/AppContext.tsx';
import { LOCALE_OPTIONS } from '../../i18n/translations.ts';
import type { LocaleCode, PublicPageId } from '../../types/hotel.ts';
import { PWAInstallButton } from '../shared/PwaControls.tsx';
import { Button, Drawer, Dropdown, SegmentedTabs } from '../ui/index.ts';

interface PublicHeaderProps {
  onNavigatePage: (page: PublicPageId, sectionId?: string) => void;
  onStartBooking: () => void;
}

export function PublicHeader({ onNavigatePage, onStartBooking }: PublicHeaderProps) {
  const {
    t,
    settings,
    portal,
    setPortal,
    publicPage,
    locale,
    setLocale,
    theme,
    toggleTheme,
    dbUser,
    signIn,
    signOut,
  } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems: Array<{ page: PublicPageId; section?: string; label: string }> = [
    { page: 'rooms', label: t.nav.rooms },
    { page: 'dining', label: t.nav.dining },
    { page: 'explore', label: t.nav.explore },
    { page: 'help', label: t.nav.help },
    { page: 'contact', label: t.nav.contact },
  ];

  const solidHeader = scrolled || publicPage !== 'home';

  const handleNav = (page: PublicPageId, section?: string) => {
    setMobileOpen(false);
    onNavigatePage(page, section);
  };

  return (
    <>
      <header
        className={`no-print fixed top-0 inset-x-0 z-40 transition-colors duration-200 ${
          solidHeader
            ? 'bg-white/95 dark:bg-zinc-950/95 backdrop-blur border-b border-stone-200 dark:border-zinc-800 text-stone-900 dark:text-stone-100'
            : 'bg-gradient-to-b from-black/65 to-transparent text-white'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleNav('home', 'hero')}
            className="font-display text-xl sm:text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0 text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 rounded"
          >
            {settings?.brandName ?? 'Midtown Suites Cairo'}
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => {
              const active = publicPage === item.page;
              return (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => handleNav(item.page, item.section)}
                  className={`relative whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
                    active ? 'font-semibold' : 'hover:opacity-80'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="public-nav-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-amber-600 rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Button
              size="sm"
              onClick={() => {
                setMobileOpen(false);
                onStartBooking();
              }}
            >
              {t.nav.bookNow}
            </Button>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-md hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title={settings?.brandName ?? 'Midtown Suites Cairo'}
        footer={
          <>
            <div className="flex items-center gap-2">
              <Dropdown<LocaleCode>
                className="flex-1"
                icon={<Globe className="w-4 h-4" />}
                value={locale}
                onChange={setLocale}
                options={LOCALE_OPTIONS.map((opt) => ({
                  value: opt.code,
                  label: opt.native,
                }))}
                ariaLabel="Language"
              />
              <Button
                variant="outline"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? t.portals.lightMode : t.portals.darkMode}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </Button>
            </div>

            <PWAInstallButton fullWidth />

            {dbUser ? (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  signOut();
                  setMobileOpen(false);
                }}
              >
                {t.portals.signOut}
              </Button>
            ) : (
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => {
                  signIn();
                  setMobileOpen(false);
                }}
              >
                {t.portals.signIn}
              </Button>
            )}
          </>
        }
      >
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`text-start px-3 py-2.5 rounded-md hover:bg-stone-100 dark:hover:bg-zinc-800 text-sm font-medium cursor-pointer ${
              publicPage === 'home' ? 'text-amber-800 dark:text-amber-400 font-semibold' : ''
            }`}
          >
            {t.nav.home}
          </button>
          {[...navItems, { page: 'policies' as PublicPageId, label: t.nav.policies }].map((item) => (
            <button
              key={item.page}
              type="button"
              onClick={() => handleNav(item.page)}
              className={`text-start px-3 py-2.5 rounded-md hover:bg-stone-100 dark:hover:bg-zinc-800 text-sm font-medium cursor-pointer ${
                publicPage === item.page ? 'text-amber-800 dark:text-amber-400 font-semibold' : ''
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="border-t border-stone-200 dark:border-zinc-800 pt-4">
          <SegmentedTabs
            className="w-full flex-wrap"
            value={portal}
            onChange={(p) => {
              setPortal(p);
              setMobileOpen(false);
            }}
            items={[
              { value: 'public', label: t.portals.publicWeb },
              { value: 'guest', label: t.portals.guestPortal },
              { value: 'admin', label: t.portals.adminDashboard },
            ]}
          />
        </div>
      </Drawer>
    </>
  );
}
