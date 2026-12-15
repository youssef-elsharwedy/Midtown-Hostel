import { useState } from 'react';
import { MapPin, Plane, Train } from 'lucide-react';
import { useApp } from '../../contexts/AppContext.tsx';
import { pickLocalized } from '../../i18n/translations.ts';
import { Button, SurfaceCard } from '../ui/index.ts';

const GUIDE_SPOTS = [
  {
    id: 'tahrir',
    nameAr: 'ميدان التحرير',
    nameEn: 'Tahrir Square',
    dist: '450 m · 5 min walk',
    bestTime: 'Morning / Evening',
    tipAr: 'نقطة الالتقاء الرئيسية في وسط البلد مع محطة مترو السادات المباشرة.',
    tipEn: 'Downtown Cairo’s central plaza and direct access to Sadat Metro interchange (Lines 1 & 2).',
    x: 35,
    y: 58,
  },
  {
    id: 'museum',
    nameAr: 'المتحف المصري',
    nameEn: 'Egyptian Museum',
    dist: '550 m · 6 min walk',
    bestTime: '09:00 Opening',
    tipAr: 'نوصي بالوصول عند الساعة التاسعة صباحاً سيراً من شارع قصر النيل.',
    tipEn: 'Arrive at 09:00 opening via a flat 6-minute walk along Qasr El Nil Street.',
    x: 30,
    y: 42,
  },
  {
    id: 'tower',
    nameAr: 'برج القاهرة والزمالك',
    nameEn: 'Cairo Tower & Zamalek',
    dist: '1.4 km · 5 min drive',
    bestTime: '17:00 Sunset',
    tipAr: 'عبر كوبري قصر النيل للاستمتاع بإطلالة ٣٦٠ درجة على النيل والجزيرة.',
    tipEn: 'Cross Qasr El Nil Bridge onto Gezira Island for 360° Nile panoramas and leafy riverside cafés.',
    x: 16,
    y: 48,
  },
  {
    id: 'azhar',
    nameAr: 'جامع الأزهر وخان الخليلي',
    nameEn: 'Al-Azhar & Khan El-Khalili',
    dist: '2.8 km · 10 min drive',
    bestTime: '15:30 – 21:00',
    tipAr: 'تجربة القاهرة التاريخية وأسواق الحرف النحاسية والعطور.',
    tipEn: 'Historic mosques, artisan brass workshops, and classic evening tea houses in Old Cairo.',
    x: 78,
    y: 44,
  },
  {
    id: 'tulun',
    nameAr: 'جامع ابن طولون ومتحف جاير أندرسون',
    nameEn: 'Ibn Tulun & Gayer-Anderson',
    dist: '3.1 km · 12 min drive',
    bestTime: 'Morning',
    tipAr: 'أحد أقدم وأجمل المعالم المعمارية العباسية المحفوظة في القاهرة.',
    tipEn: 'Remarkably preserved 9th-century courtyard mosque paired with an ornate Ottoman townhouse museum.',
    x: 64,
    y: 78,
  },
];

export function ExploreCairoPage({ onBookTransfer }: { onBookTransfer: () => void }) {
  const { t, locale, settings, contentPages, setPendingAirportTransfer } = useApp();
  const [selected, setSelected] = useState(GUIDE_SPOTS[1]);

  const locationContent = contentPages.find((p) => p.slug === 'location');

  return (
    <div className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
      <div className="max-w-3xl space-y-3 border-b border-stone-200 dark:border-zinc-800 pb-8">
        <p className="text-xs font-medium text-amber-800 dark:text-amber-400">
          {settings ? pickLocalized(settings.address, locale) : 'Downtown Cairo'}
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-stone-900 dark:text-stone-100 leading-tight">
          {locationContent ? pickLocalized(locationContent.title, locale) : t.pages.exploreTitle}
        </h1>
        <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
          {locationContent ? pickLocalized(locationContent.body, locale) : t.pages.exploreSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 relative min-h-[380px] rounded-xl border border-stone-200 dark:border-zinc-800 bg-stone-200/70 dark:bg-zinc-900 overflow-hidden">
          <svg viewBox="0 0 100 100" className="w-full h-full min-h-[380px]" preserveAspectRatio="none">
            <path
              d="M 22 0 Q 26 45 18 100"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              className="text-sky-200/70 dark:text-sky-950/70"
            />
            <line x1="0" y1="52" x2="100" y2="48" stroke="currentColor" strokeWidth="0.8" className="text-stone-400/50 dark:text-zinc-700" />
            <line x1="36" y1="0" x2="34" y2="100" stroke="currentColor" strokeWidth="0.8" className="text-stone-400/50 dark:text-zinc-700" />
            <circle cx="35" cy="58" r="4" fill="none" stroke="currentColor" strokeWidth="0.8" className="text-stone-400 dark:text-zinc-600" />
          </svg>

          <div
            style={{ left: '48%', top: '52%' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 bg-amber-700 text-white shadow-sm"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span className="whitespace-nowrap">Midtown Suites</span>
          </div>

          {GUIDE_SPOTS.map((spot) => {
            const active = selected.id === spot.id;
            return (
              <button
                key={spot.id}
                type="button"
                onClick={() => setSelected(spot)}
                style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors ${
                  active
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-zinc-900'
                    : 'bg-white dark:bg-zinc-800 text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-zinc-700'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap">{locale === 'ar' ? spot.nameAr : spot.nameEn}</span>
              </button>
            );
          })}
        </div>

        <SurfaceCard className="lg:col-span-5 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <span className="text-xs font-medium text-amber-800 dark:text-amber-400 tabular-nums">
              {selected.dist} · {selected.bestTime}
            </span>
            <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
              {locale === 'ar' ? selected.nameAr : selected.nameEn}
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              {locale === 'ar' ? selected.tipAr : selected.tipEn}
            </p>
          </div>

          <div className="divide-y divide-stone-100 dark:divide-zinc-800 border-t border-stone-200 dark:border-zinc-800 pt-3">
            {GUIDE_SPOTS.map((spot) => (
              <button
                key={spot.id}
                type="button"
                onClick={() => setSelected(spot)}
                className={`w-full py-2.5 px-2 flex items-center justify-between text-start text-xs rounded cursor-pointer ${
                  selected.id === spot.id
                    ? 'bg-stone-100 dark:bg-zinc-800 font-semibold'
                    : 'hover:bg-stone-50 dark:hover:bg-zinc-800/40'
                }`}
              >
                <span>{locale === 'ar' ? spot.nameAr : spot.nameEn}</span>
                <span className="text-stone-500 tabular-nums">{spot.dist}</span>
              </button>
            ))}
          </div>
        </SurfaceCard>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SurfaceCard className="p-6 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-stone-900 dark:text-stone-100">
            <Plane className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            <span>
              {locale === 'ar'
                ? 'الوصول من مطار القاهرة الدولي (CAI)'
                : 'Cairo International Airport (CAI) Arrival'}
            </span>
          </div>
          <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
            {locale === 'ar'
              ? `المسافة ٢١ كم (٣٥–٤٥ دقيقة). نوفر سيارة خاصة بسعر ثابت $${settings?.airportTransferFeeUsd ?? 35} شاملة تتبع الرحلة واستقبال الصالة.`
              : `21 km from Downtown Cairo (35–45 minutes depending on traffic). Reserve our fixed-rate $${settings?.airportTransferFeeUsd ?? 35} private hotel sedan directly at checkout.`}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setPendingAirportTransfer(true);
              onBookTransfer();
            }}
          >
            {t.pages.requestWithBooking}
          </Button>
        </SurfaceCard>

        <SurfaceCard className="p-6 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-stone-900 dark:text-stone-100">
            <Train className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            <span>{locale === 'ar' ? 'محطات مترو القاهرة القريبة' : 'Nearby Cairo Metro Stations'}</span>
          </div>
          <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
            {locale === 'ar'
              ? 'محطة السادات (الخط ١ و٢) على بُعد ٥ دقائق سيراً، ومحطة جمال عبد الناصر (الخط ١ و٣) على بُعد ٧ دقائق سيراً نحو المتحف والقاهرة الجديدة.'
              : 'Sadat Station (Lines 1 & 2) is a 5-minute walk; Nasser Station (Lines 1 & 3) is 7 minutes away for rapid transit across Greater Cairo.'}
          </p>
        </SurfaceCard>
      </div>
    </div>
  );
}
