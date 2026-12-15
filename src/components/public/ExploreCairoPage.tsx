import { Plane, Train } from 'lucide-react';
import { useApp } from '../../contexts/AppContext.tsx';
import { pickLocalized } from '../../i18n/translations.ts';
import { DowntownCairoMap } from '../shared/DowntownCairoMap.tsx';
import { Button, SurfaceCard } from '../ui/index.ts';

export function ExploreCairoPage({ onBookTransfer }: { onBookTransfer: () => void }) {
  const { t, locale, settings, contentPages, setPendingAirportTransfer } = useApp();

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

      <DowntownCairoMap variant="full" />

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
