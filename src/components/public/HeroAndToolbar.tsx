import { useEffect, useState } from 'react';
import { Calendar, Globe, LogIn, LogOut, Moon, RotateCcw, Shield, Sun, User, Users } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../contexts/AppContext.tsx';
import { LOCALE_OPTIONS } from '../../i18n/translations.ts';
import type { LocaleCode } from '../../types/hotel.ts';
import { PWAInstallButton } from '../shared/PwaControls.tsx';
import { Button, DatePicker, Dropdown, Field, SegmentedTabs, SurfaceCard } from '../ui/index.ts';

const HERO_SLIDES = [
  '/src/assets/images/hero_cairo_boutique_1797330835284.jpg',
  '/src/assets/images/hotel_dining_terrace_1797330837366.jpg',
];

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function HeroAndToolbar({ onScrollToRooms }: { onScrollToRooms: () => void }) {
  const {
    t,
    locale,
    setLocale,
    theme,
    toggleTheme,
    portal,
    setPortal,
    dbUser,
    signIn,
    signOut,
    checkIn,
    checkOut,
    guests,
    setSearchParams,
  } = useApp();

  const [slideIdx, setSlideIdx] = useState(0);
  const [draftCheckIn, setDraftCheckIn] = useState(checkIn);
  const [draftCheckOut, setDraftCheckOut] = useState(checkOut);
  const [draftGuests, setDraftGuests] = useState<number>(guests);

  const todayIso = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const handleCheckInChange = (nextIn: string) => {
    setDraftCheckIn(nextIn);
    if (draftCheckOut <= nextIn) {
      setDraftCheckOut(addDays(nextIn, 1));
    }
  };

  const defaultCheckIn = addDays(todayIso, 7);
  const defaultCheckOut = addDays(todayIso, 10);
  const isSearchDirty =
    draftCheckIn !== defaultCheckIn || draftCheckOut !== defaultCheckOut || draftGuests !== 2;

  const handleResetSearch = () => {
    setDraftCheckIn(defaultCheckIn);
    setDraftCheckOut(defaultCheckOut);
    setDraftGuests(2);
    setSearchParams(defaultCheckIn, defaultCheckOut, 2);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams(draftCheckIn, draftCheckOut, draftGuests);
    onScrollToRooms();
  };

  return (
    <section id="hero" className="relative">
      <div className="relative h-[560px] sm:h-[620px] w-full overflow-hidden bg-zinc-900">
        <AnimatePresence mode="wait">
          <motion.img
            key={HERO_SLIDES[slideIdx]}
            src={HERO_SLIDES[slideIdx]}
            alt="Midtown Suites Cairo"
            referrerPolicy="no-referrer"
            initial={{ opacity: 0.35, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.35 }}
            transition={{ duration: 0.8 }}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </AnimatePresence>

        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/30" />

        <div className="relative z-10 max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-14 sm:pb-16">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="text-xs sm:text-sm text-amber-200/95 font-medium mb-3"
          >
            {t.hero.kicker}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-white font-semibold tracking-tight leading-[1.12] max-w-3xl"
            style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
          >
            {t.hero.headline}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 text-sm sm:text-base text-stone-200 max-w-2xl leading-relaxed"
          >
            {t.hero.subheadline}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 flex flex-wrap items-center gap-4"
          >
            <Button size="lg" onClick={onScrollToRooms}>
              {t.nav.bookNow}
            </Button>
            <span className="text-xs sm:text-sm text-stone-300">{t.hero.checkInOutNote}</span>
          </motion.div>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20 space-y-4"
      >
        <SurfaceCard className="shadow-lg p-4 sm:p-5">
          <form
            onSubmit={handleSearch}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
          >
            <Field label={t.hero.checkIn} icon={<Calendar className="w-3.5 h-3.5" />}>
              <DatePicker
                value={draftCheckIn}
                onChange={handleCheckInChange}
                minDate={todayIso}
                rangeStart={draftCheckIn}
                rangeEnd={draftCheckOut}
                locale={locale}
                ariaLabel={t.hero.checkIn}
              />
            </Field>

            <Field label={t.hero.checkOut} icon={<Calendar className="w-3.5 h-3.5" />}>
              <DatePicker
                value={draftCheckOut}
                onChange={setDraftCheckOut}
                minDate={addDays(draftCheckIn, 1)}
                rangeStart={draftCheckIn}
                rangeEnd={draftCheckOut}
                locale={locale}
                ariaLabel={t.hero.checkOut}
              />
            </Field>

            <Field label={t.hero.guests} icon={<Users className="w-3.5 h-3.5" />}>
              <Dropdown<number>
                className="w-full"
                value={draftGuests}
                onChange={setDraftGuests}
                options={[1, 2, 3, 4].map((num) => ({
                  value: num,
                  label: `${num} ${t.common.guestsUnit}`,
                }))}
                ariaLabel={t.hero.guests}
              />
            </Field>

            <div className="flex items-center gap-2">
              <Button type="submit" variant="secondary" className="flex-1">
                {t.hero.checkAvailability}
              </Button>
              {isSearchDirty && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetSearch}
                  title={t.documents.reset}
                  aria-label={t.documents.reset}
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>
              )}
            </div>
          </form>
        </SurfaceCard>

        <SurfaceCard className="px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <SegmentedTabs
            value={portal}
            onChange={setPortal}
            items={[
              { value: 'public', label: t.portals.publicWeb },
              {
                value: 'guest',
                label: t.portals.guestPortal,
                icon: <User className="w-3.5 h-3.5" />,
              },
              {
                value: 'admin',
                label: t.portals.adminDashboard,
                icon: <Shield className="w-3.5 h-3.5" />,
              },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <Dropdown<LocaleCode>
              size="sm"
              align="end"
              icon={<Globe className="w-3.5 h-3.5" />}
              value={locale}
              onChange={setLocale}
              options={LOCALE_OPTIONS.map((opt) => ({
                value: opt.code,
                label: opt.native,
              }))}
              ariaLabel="Language selector"
            />

            <Button
              variant="outline"
              size="sm"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t.portals.lightMode : t.portals.darkMode}
              title={theme === 'dark' ? t.portals.lightMode : t.portals.darkMode}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-stone-700" />
              )}
            </Button>

            <PWAInstallButton />

            {dbUser ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPortal(dbUser.role === 'GUEST' ? 'guest' : 'admin')}
                >
                  {dbUser.fullName || dbUser.email}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={signOut}
                  title={t.portals.signOut}
                  aria-label={t.portals.signOut}
                >
                  <LogOut className="w-3.5 h-3.5" />
                </Button>
              </div>
            ) : (
              <Button variant="secondary" size="sm" onClick={signIn}>
                <LogIn className="w-3.5 h-3.5" />
                <span>{t.portals.signIn}</span>
              </Button>
            )}
          </div>
        </SurfaceCard>
      </motion.div>
    </section>
  );
}
