import { useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AppProvider, useApp } from './contexts/AppContext.tsx';
import { PublicHeader } from './components/public/PublicHeader.tsx';
import { PublicFooter } from './components/public/PublicFooter.tsx';
import { HeroAndToolbar } from './components/public/HeroAndToolbar.tsx';
import { RoomsSection } from './components/public/RoomsSection.tsx';
import { BookingCheckoutSection } from './components/public/BookingCheckoutSection.tsx';
import { LocationFacilitiesGalleryReviews } from './components/public/LocationFacilitiesGalleryReviews.tsx';
import { HelpCenterPage } from './components/public/HelpCenterPage.tsx';
import { DiningExperiencesPage } from './components/public/DiningExperiencesPage.tsx';
import { ExploreCairoPage } from './components/public/ExploreCairoPage.tsx';
import {
  ContactPageView,
  PoliciesPageView,
} from './components/public/PoliciesAndContactPages.tsx';
import { GuestPortal } from './components/guest/GuestPortal.tsx';
import { AdminDashboard } from './components/admin/AdminDashboard.tsx';
import { CookieConsentBanner } from './components/shared/CookieConsentBanner.tsx';
import { OfflineIndicator } from './components/shared/PwaControls.tsx';
import { PrintReceiptHost } from './components/shared/PrintReceiptHost.tsx';
import { ToastViewport } from './components/shared/Toast.tsx';
import type { PublicPageId, RoomTypeDTO } from './types/hotel.ts';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

function HotelPlatformShell() {
  const { portal, publicPage, setPublicPage, settings } = useApp();
  const [selectedRoom, setSelectedRoom] = useState<RoomTypeDTO | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Inject Hotel JSON-LD Schema dynamically
  useEffect(() => {
    const scriptId = 'hotel-jsonld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Hotel',
      name: settings?.brandName ?? 'Midtown Suites Cairo',
      description:
        'Boutique hotel in Downtown Cairo steps from Tahrir Square and the Egyptian Museum.',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '14 Qasr El Nil St, Downtown',
        addressLocality: 'Cairo',
        addressCountry: 'EG',
      },
      checkinTime: settings?.checkInTime ?? '15:00',
      checkoutTime: settings?.checkOutTime ?? '11:00',
      telephone: settings?.contactPhone ?? '+20 2 2395 0100',
    });
  }, [settings]);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleNavigatePage = (page: PublicPageId, sectionId?: string) => {
    setPublicPage(page);
    if (page === 'home' && sectionId) {
      setTimeout(() => scrollTo(sectionId), 80);
    }
  };

  const handleSelectRoomForBooking = (room: RoomTypeDTO) => {
    setSelectedRoom(room);
    if (publicPage !== 'home') {
      setPublicPage('home');
      setTimeout(() => scrollTo('booking-checkout'), 120);
    } else {
      setTimeout(() => scrollTo('booking-checkout'), 60);
    }
  };

  const handleStartBooking = () => {
    if (publicPage !== 'home') {
      setPublicPage('home');
      setTimeout(() => scrollTo('booking-checkout'), 120);
    } else {
      scrollTo('booking-checkout');
    }
  };

  return (
    <>
      <div id="app-shell-container">
        {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <AnimatePresence mode="wait">
        {portal === 'guest' ? (
          <motion.div
            key="portal-guest"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <GuestPortal />
          </motion.div>
        ) : portal === 'admin' ? (
          <motion.div
            key="portal-admin"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <AdminDashboard />
          </motion.div>
        ) : (
          <motion.div
            key="portal-public"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="min-h-screen flex flex-col bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-stone-100"
          >
            <PublicHeader
              onNavigatePage={handleNavigatePage}
              onStartBooking={handleStartBooking}
            />
            <main className="flex-1">
              <AnimatePresence mode="wait">
                <motion.div
                  key={publicPage}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  {publicPage === 'home' && (
                    <>
                      <HeroAndToolbar onScrollToRooms={() => scrollTo('rooms')} />
                      <RoomsSection onSelectRoomForBooking={handleSelectRoomForBooking} />
                      <BookingCheckoutSection
                        selectedRoom={selectedRoom}
                        onSelectRoom={setSelectedRoom}
                      />
                      <LocationFacilitiesGalleryReviews />
                    </>
                  )}

                  {publicPage === 'rooms' && (
                    <>
                      <RoomsSection standalone onSelectRoomForBooking={handleSelectRoomForBooking} />
                      <BookingCheckoutSection
                        selectedRoom={selectedRoom}
                        onSelectRoom={setSelectedRoom}
                      />
                    </>
                  )}

                  {publicPage === 'dining' && (
                    <DiningExperiencesPage onRequestBooking={handleStartBooking} />
                  )}

                  {publicPage === 'explore' && (
                    <ExploreCairoPage onBookTransfer={handleStartBooking} />
                  )}

                  {publicPage === 'help' && <HelpCenterPage />}

                  {publicPage === 'policies' && <PoliciesPageView />}

                  {publicPage === 'contact' && <ContactPageView />}
                </motion.div>
              </AnimatePresence>
            </main>
            <PublicFooter />
          </motion.div>
        )}
      </AnimatePresence>
      </div>
      <div className="no-print">
        <CookieConsentBanner />
        <OfflineIndicator />
        <ToastViewport />
      </div>
      <PrintReceiptHost />
    </>
  );
}

export default function App() {
  const shell = <HotelPlatformShell />;
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        {GOOGLE_MAPS_API_KEY ? (
          <APIProvider
            apiKey={GOOGLE_MAPS_API_KEY}
            libraries={['places', 'routes', 'marker']}
            region="EG"
          >
            {shell}
          </APIProvider>
        ) : (
          shell
        )}
      </AppProvider>
    </MotionConfig>
  );
}
