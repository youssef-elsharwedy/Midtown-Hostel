import { useEffect, useState } from 'react';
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
import { ToastViewport } from './components/shared/Toast.tsx';
import type { PublicPageId, RoomTypeDTO } from './types/hotel.ts';

function HotelPlatformShell() {
  const { portal, publicPage, setPublicPage, settings } = useApp();
  const [selectedRoom, setSelectedRoom] = useState<RoomTypeDTO | null>(null);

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
      {portal === 'guest' ? (
        <GuestPortal />
      ) : portal === 'admin' ? (
        <AdminDashboard />
      ) : (
        <div className="min-h-screen flex flex-col bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-stone-100">
          <PublicHeader
            onNavigatePage={handleNavigatePage}
            onStartBooking={handleStartBooking}
          />
          <main className="flex-1">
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
          </main>
          <PublicFooter />
        </div>
      )}
      <ToastViewport />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <HotelPlatformShell />
    </AppProvider>
  );
}
