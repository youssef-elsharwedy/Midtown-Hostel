import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';
import { DICTIONARIES, LOCALE_OPTIONS, type UiDictionary } from '../i18n/translations.ts';
import type {
  AmenityDTO,
  ContentPageDTO,
  HotelSettingsDTO,
  LocaleCode,
  MediaAssetDTO,
  PublicPageId,
  ReviewDTO,
  RoomTypeDTO,
  UserProfileDTO,
} from '../types/hotel.ts';

export type PortalMode = 'public' | 'guest' | 'admin';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  locale: LocaleCode;
  setLocale: (l: LocaleCode) => void;
  dir: 'rtl' | 'ltr';
  t: UiDictionary;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  portal: PortalMode;
  setPortal: (p: PortalMode) => void;
  publicPage: PublicPageId;
  setPublicPage: (page: PublicPageId) => void;
  selectedRoomForCheckout: RoomTypeDTO | null;
  setSelectedRoomForCheckout: (room: RoomTypeDTO | null) => void;
  pendingSpecialRequest: string;
  setPendingSpecialRequest: (text: string) => void;
  pendingAirportTransfer: boolean;
  setPendingAirportTransfer: (v: boolean) => void;
  firebaseUser: FirebaseUser | null;
  dbUser: UserProfileDTO | null;
  authLoading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  // Shared public catalog
  settings: HotelSettingsDTO | null;
  amenities: AmenityDTO[];
  roomTypes: RoomTypeDTO[];
  reviews: ReviewDTO[];
  contentPages: ContentPageDTO[];
  mediaAssets: MediaAssetDTO[];
  catalogLoading: boolean;
  catalogError: string | null;
  checkIn: string;
  checkOut: string;
  guests: number;
  setSearchParams: (checkIn: string, checkOut: string, guests: number) => void;
  refreshCatalog: (ci?: string, co?: string, g?: number) => Promise<void>;
  toasts: ToastMessage[];
  notify: (text: string, tone?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function addDaysIso(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('msc_locale') : null;
    return (saved as LocaleCode) || 'ar';
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('msc_theme') : null;
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [portal, setPortal] = useState<PortalMode>('public');
  const [publicPage, setPublicPageState] = useState<PublicPageId>('home');
  const [selectedRoomForCheckout, setSelectedRoomForCheckout] = useState<RoomTypeDTO | null>(null);
  const [pendingSpecialRequest, setPendingSpecialRequest] = useState('');
  const [pendingAirportTransfer, setPendingAirportTransfer] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [dbUser, setDbUser] = useState<UserProfileDTO | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [settings, setSettings] = useState<HotelSettingsDTO | null>(null);
  const [amenities, setAmenities] = useState<AmenityDTO[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomTypeDTO[]>([]);
  const [reviews, setReviews] = useState<ReviewDTO[]>([]);
  const [contentPages, setContentPages] = useState<ContentPageDTO[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAssetDTO[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [checkIn, setCheckIn] = useState<string>(() => addDaysIso(7));
  const [checkOut, setCheckOut] = useState<string>(() => addDaysIso(10));
  const [guests, setGuests] = useState<number>(2);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const setPublicPage = useCallback((page: PublicPageId) => {
    setPortal('public');
    setPublicPageState(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const notify = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const dir = LOCALE_OPTIONS.find((o) => o.code === locale)?.dir ?? 'rtl';

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    window.localStorage.setItem('msc_locale', locale);
  }, [locale, dir]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    window.localStorage.setItem('msc_theme', theme);
  }, [theme]);

  const setLocale = useCallback((l: LocaleCode) => {
    setLocaleState(l);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const syncBackendUser = useCallback(async () => {
    try {
      const res = await authFetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setDbUser(data.user);
      } else {
        setDbUser(null);
      }
    } catch {
      setDbUser(null);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await syncBackendUser();
      } else {
        setDbUser(null);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, [syncBackendUser]);

  const signIn = useCallback(async () => {
    try {
      await signInWithGoogle();
      await syncBackendUser();
      notify(locale === 'ar' ? 'تم تسجيل الدخول بنجاح' : 'Signed in successfully', 'success');
    } catch (err) {
      console.error('Sign in failed:', err);
      notify(locale === 'ar' ? 'تعذر تسجيل الدخول' : 'Sign-in could not be completed', 'error');
    }
  }, [locale, notify, syncBackendUser]);

  const signOut = useCallback(async () => {
    await logOut();
    setDbUser(null);
    setPortal('public');
    notify(locale === 'ar' ? 'تم تسجيل الخروج' : 'Signed out', 'info');
  }, [locale, notify]);

  const refreshCatalog = useCallback(
    async (ci = checkIn, co = checkOut, g = guests) => {
      setCatalogLoading(true);
      setCatalogError(null);
      try {
        const qs = new URLSearchParams({
          checkIn: ci,
          checkOut: co,
          guests: String(g),
        });
        const res = await fetch(`/api/bootstrap?${qs.toString()}`);
        if (!res.ok) {
          throw new Error('Failed to load hotel catalog');
        }
        const data = await res.json();
        setSettings(data.settings);
        setAmenities(data.amenities);
        setRoomTypes(data.roomTypes);
        setReviews(data.reviews);
        setContentPages(data.contentPages);
        setMediaAssets(data.mediaAssets);
      } catch (err) {
        setCatalogError(err instanceof Error ? err.message : 'Unable to reach server');
      } finally {
        setCatalogLoading(false);
      }
    },
    [checkIn, checkOut, guests],
  );

  useEffect(() => {
    refreshCatalog(checkIn, checkOut, guests);
  }, []);

  const setSearchParams = useCallback(
    (ci: string, co: string, g: number) => {
      setCheckIn(ci);
      setCheckOut(co);
      setGuests(g);
      refreshCatalog(ci, co, g);
    },
    [refreshCatalog],
  );

  return (
    <AppContext.Provider
      value={{
        locale,
        setLocale,
        dir,
        t: DICTIONARIES[locale],
        theme,
        toggleTheme,
        portal,
        setPortal,
        publicPage,
        setPublicPage,
        selectedRoomForCheckout,
        setSelectedRoomForCheckout,
        pendingSpecialRequest,
        setPendingSpecialRequest,
        pendingAirportTransfer,
        setPendingAirportTransfer,
        firebaseUser,
        dbUser,
        authLoading,
        signIn,
        signOut,
        refreshUser: syncBackendUser,
        settings,
        amenities,
        roomTypes,
        reviews,
        contentPages,
        mediaAssets,
        catalogLoading,
        catalogError,
        checkIn,
        checkOut,
        guests,
        setSearchParams,
        refreshCatalog,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
