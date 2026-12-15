import { useMemo, useState } from 'react';
import { Clock, Compass, Coffee, UtensilsCrossed } from 'lucide-react';
import { useApp } from '../../contexts/AppContext.tsx';
import { pickLocalized } from '../../i18n/translations.ts';
import { SafeImage } from '../shared/FacilityIcon.tsx';
import { Button, SegmentedTabs, SurfaceCard } from '../ui/index.ts';

type MenuFilter = 'all' | 'breakfast' | 'evening' | 'beverages';

const MENU_ITEMS: Array<{
  id: string;
  category: Exclude<MenuFilter, 'all'>;
  dietary: string;
  priceUsd: number;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
}> = [
  {
    id: 'baladi-breakfast',
    category: 'breakfast',
    dietary: 'Halal · Vegetarian',
    priceUsd: 0,
    nameAr: 'صينية الإفطار القاهرية الكاملة',
    nameEn: 'Cairo Heritage Morning Spread',
    descAr: 'فول مدمس بزيت الزيتون، طعمية ساخنة بالسمسم، جبنة بيضاء بالطماطم، عسل أبيض مع خبز بلدي طازج.',
    descEn: 'Slow-simmered ful medames with cold-pressed olive oil, sesame taameya, domiati cheese, honeycomb, and warm baladi bread.',
  },
  {
    id: 'shakshuka-skillet',
    category: 'breakfast',
    dietary: 'Halal · Gluten-Free Option',
    priceUsd: 0,
    nameAr: 'شكشوكة الطماطم المحمصة والكمون',
    nameEn: 'Roasted Tomato & Cumin Shakshuka',
    descAr: 'بيض بلدي مطهو في صلصة الطماطم والفلفل المشوي مع البقدونس والزعتر.',
    descEn: 'Farm eggs poached in spiced vine-tomato reduction with bell peppers, wild zaatar, and grilled flatbread.',
  },
  {
    id: 'rooftop-mezze',
    category: 'evening',
    dietary: 'Halal · Vegan Option',
    priceUsd: 16,
    nameAr: 'مقبلات التراس المسائية',
    nameEn: 'Sunset Terrace Mezze Tasting',
    descAr: 'حمص بالطحينة، بابا غنوج مدخن، ورق عنب، وكبيبة مقرمشة مع مخللات منزلية.',
    descEn: 'Velvety tahini hummus, wood-smoked baba ghanoush, herb-rolled vine leaves, and crispy kibbeh.',
  },
  {
    id: 'nile-tagine',
    category: 'evening',
    dietary: 'Halal',
    priceUsd: 24,
    nameAr: 'طاجن عكاوي أو خضار موسمية بالفخار',
    nameEn: 'Clay-Pot Downtown Tagine',
    descAr: 'مطهو على نار هادئة بالأعشاب المصرية ويُقدم مع أرز بالشعرية وسلطة بلدي.',
    descEn: 'Slow-braised spiced beef or seasonal vegetable clay-pot tagine served with vermicelli rice and crisp baladi salad.',
  },
  {
    id: 'mint-tea',
    category: 'beverages',
    dietary: 'Complimentary for Guests',
    priceUsd: 0,
    nameAr: 'شاي بالنعناع الطازج أو كركديه أسواني',
    nameEn: 'Fresh Garden Mint Tea & Aswan Hibiscus',
    descAr: 'يُقدم ساخناً أو مثلجاً مع إطلالة الغروب من التراس.',
    descEn: 'Brewed to order with fresh mint leaves or chilled Aswan karkadeh flowers.',
  },
  {
    id: 'arabic-coffee',
    category: 'beverages',
    dietary: 'Artisanal Roast',
    priceUsd: 4,
    nameAr: 'قهوة تركية بالهيل أو إسبريسو',
    nameEn: 'Cardamom Turkish Coffee & Espresso',
    descAr: 'محمصة يومياً وتُقدم على طريقة المقاهي القاهرية الكلاسيكية.',
    descEn: 'Freshly ground single-origin roast prepared with crushed green cardamom or pulled as double espresso.',
  },
];

const EXPERIENCES = [
  {
    id: 'cai-transfer',
    duration: '45 min',
    priceLabel: '$35 fixed sedan',
    titleAr: 'استقبال وتوصيل خاص من مطار القاهرة (CAI)',
    titleEn: 'Private Cairo Airport (CAI) Chauffeur Pickup',
    descAr: 'استقبال داخل صالة الوصول مع متابعة مواعيد الرحلات على مدار ٢٤ ساعة.',
    descEn: 'Meet-and-greet outside arrivals with real-time flight tracking 24/7.',
    isAirportTransfer: true,
  },
  {
    id: 'giza-gem',
    duration: 'Half Day · 5h',
    priceLabel: '$85 per private car',
    titleAr: 'جولة خاصة: أهرامات الجيزة والمتحف المصري الكبير',
    titleEn: 'Private Excursion: Giza Plateau & Grand Egyptian Museum',
    descAr: 'سيارة حديثة مكيفة وسائق متمرس مع انطلاق مبكر من باب الفندق لتفادي الزحام.',
    descEn: 'Early morning departure from the hotel lobby in a private air-conditioned sedan.',
    isAirportTransfer: false,
  },
  {
    id: 'islamic-walk',
    duration: '3h Walking',
    priceLabel: '$45 per guest',
    titleAr: 'جولة سيراً في القاهرة الفاطمية والأزهر وخان الخليلي',
    titleEn: 'Guided Heritage Walk: Al-Azhar, Moez St & Khan El-Khalili',
    descAr: 'اكتشف المساجد التاريخية والوكالات التراثية برفقة مرشد مرخص.',
    descEn: 'Curated architectural walk through historic mosques and medieval caravanserais with a licensed guide.',
    isAirportTransfer: false,
  },
];

export function DiningExperiencesPage({ onRequestBooking }: { onRequestBooking: () => void }) {
  const {
    t,
    locale,
    contentPages,
    settings,
    setPendingSpecialRequest,
    setPendingAirportTransfer,
    notify,
  } = useApp();
  const [menuFilter, setMenuFilter] = useState<MenuFilter>('all');

  const diningContent = contentPages.find((p) => p.slug === 'dining');

  const filteredMenu = useMemo(() => {
    if (menuFilter === 'all') return MENU_ITEMS;
    return MENU_ITEMS.filter((item) => item.category === menuFilter);
  }, [menuFilter]);

  const handleAddExperience = (exp: (typeof EXPERIENCES)[number]) => {
    if (exp.isAirportTransfer) {
      setPendingAirportTransfer(true);
    } else {
      const label = locale === 'ar' ? exp.titleAr : exp.titleEn;
      setPendingSpecialRequest(label);
    }
    notify(
      locale === 'ar'
        ? 'تمت إضافة التجربة إلى نموذج الحجز المباشر'
        : 'Experience pre-filled in your booking request',
      'success',
    );
    onRequestBooking();
  };

  return (
    <div className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-4">
          <p className="text-xs font-medium text-amber-800 dark:text-amber-400">
            {settings?.brandName ?? 'Midtown Suites Cairo'} · Rooftop Terrace
          </p>
          <h1
            className="font-display text-3xl sm:text-5xl font-semibold text-stone-900 dark:text-stone-100 leading-tight"
            style={{ textWrap: 'balance' }}
          >
            {diningContent ? pickLocalized(diningContent.title, locale) : t.pages.diningTitle}
          </h1>
          <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
            {diningContent ? pickLocalized(diningContent.body, locale) : t.pages.diningSubtitle}
          </p>
          <div className="pt-2 flex flex-wrap gap-6 text-xs text-stone-600 dark:text-stone-400 tabular-nums">
            <div className="flex items-center gap-2">
              <Coffee className="w-4 h-4 text-amber-700 dark:text-amber-400" />
              <span>Breakfast 07:00 – 11:00</span>
            </div>
            <div className="flex items-center gap-2">
              <UtensilsCrossed className="w-4 h-4 text-amber-700 dark:text-amber-400" />
              <span>Evening Terrace 17:00 – 23:30</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 aspect-[16/10] lg:aspect-auto lg:min-h-[360px] rounded-xl overflow-hidden border border-stone-200 dark:border-zinc-800 bg-stone-100 dark:bg-zinc-900">
          <SafeImage
            src="/src/assets/images/hotel_dining_terrace_1797330837366.jpg"
            alt="Rooftop Terrace Dining"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 dark:border-zinc-800 pb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100">
              {locale === 'ar' ? 'قائمة التراس اليومية' : 'Terrace Kitchen Menu'}
            </h2>
          </div>

          <SegmentedTabs<MenuFilter>
            value={menuFilter}
            onChange={setMenuFilter}
            items={[
              { value: 'all', label: t.sections.filterAll },
              { value: 'breakfast', label: locale === 'ar' ? 'الإفطار' : 'Breakfast' },
              { value: 'evening', label: locale === 'ar' ? 'المساء' : 'Evening' },
              { value: 'beverages', label: locale === 'ar' ? 'المشروبات' : 'Beverages' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredMenu.map((item) => (
            <SurfaceCard key={item.id} className="p-5 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-[11px] font-medium text-amber-800 dark:text-amber-400">
                    {item.dietary}
                  </span>
                  <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100 mt-0.5">
                    {locale === 'ar' ? item.nameAr : item.nameEn}
                  </h3>
                </div>
                <span className="text-sm font-semibold tabular-nums text-stone-900 dark:text-stone-100 shrink-0">
                  {item.priceUsd === 0
                    ? locale === 'ar'
                      ? 'مشمول / مجاني'
                      : 'Included'
                    : `$${item.priceUsd}`}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                {locale === 'ar' ? item.descAr : item.descEn}
              </p>
            </SurfaceCard>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <div className="border-b border-stone-200 dark:border-zinc-800 pb-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100">
            {t.pages.experiencesTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {EXPERIENCES.map((exp) => (
            <SurfaceCard key={exp.id} className="p-6 flex flex-col justify-between gap-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                    {exp.duration}
                  </span>
                  <span className="font-semibold text-amber-800 dark:text-amber-400">
                    {exp.isAirportTransfer
                      ? `$${settings?.airportTransferFeeUsd ?? 35}`
                      : exp.priceLabel}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                  {locale === 'ar' ? exp.titleAr : exp.titleEn}
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  {locale === 'ar' ? exp.descAr : exp.descEn}
                </p>
              </div>
              <Button variant="outline" className="w-full" onClick={() => handleAddExperience(exp)}>
                <Compass className="w-4 h-4" />
                <span>{t.pages.requestWithBooking}</span>
              </Button>
            </SurfaceCard>
          ))}
        </div>
      </section>
    </div>
  );
}
