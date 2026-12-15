import { useMemo, useState } from 'react';
import { FileDown, HelpCircle, Mail, Phone, Printer, RotateCcw, Search } from 'lucide-react';
import { useApp } from '../../contexts/AppContext.tsx';
import { pickLocalized } from '../../i18n/translations.ts';
import { downloadBookingFolioPdf } from '../../lib/documents.ts';
import type { PublicBookingLookupDTO } from '../../types/hotel.ts';
import { triggerBookingReceiptPrint } from '../shared/PrintReceiptHost.tsx';
import {
  Accordion,
  Button,
  Field,
  Input,
  SegmentedTabs,
  StatusText,
  SurfaceCard,
} from '../ui/index.ts';

type FaqCategory = 'all' | 'stay' | 'airport' | 'payments' | 'policies';

interface FaqEntry {
  id: string;
  category: Exclude<FaqCategory, 'all'>;
  metaAr: string;
  metaEn: string;
  qAr: string;
  qEn: string;
  aAr: string;
  aEn: string;
}

const FAQ_ENTRIES: FaqEntry[] = [
  {
    id: 'checkin-hours',
    category: 'stay',
    metaAr: 'الوصول والمغادرة',
    metaEn: 'Check-in & Stay',
    qAr: 'ما هي مواعيد تسجيل الوصول والمغادرة، وهل يتوفر تسجيل وصول مبكر؟',
    qEn: 'What are check-in and check-out hours, and is early check-in possible?',
    aAr: 'يبدأ تسجيل الوصول الساعة ١٥:٠٠ وتستمر المغادرة حتى الساعة ١١:٠٠ صباحاً. يتواجد مكتب الاستقبال على مدار ٢٤ ساعة؛ وعند وصولكم مبكراً نحتفظ بأمتعتكم مجاناً ونوفر الغرفة فور جاهزيتها أو بتمديد مرن عند التوافر.',
    aEn: 'Standard check-in starts at 15:00 and check-out is until 11:00. Our front desk operates 24/7; if your flight lands early, we store your luggage free of charge and prioritize your suite as soon as housekeeping clears it.',
  },
  {
    id: 'airport-pickup',
    category: 'airport',
    metaAr: 'مطار القاهرة',
    metaEn: 'Airport & Transit',
    qAr: 'كيف تعمل خدمة النقل من مطار القاهرة الدولي (CAI)؟',
    qEn: 'How does private pickup from Cairo International Airport (CAI) work?',
    aAr: 'نوفر سيارة خاصة مكيفة مع سائق ينتظركم في صالة الوصول (المباني ١ أو ٢ أو ٣) حاملاً لافتة باسم الضيف. تستغرق الرحلة إلى وسط البلد ٣٥-٤٥ دقيقة ويمكن إضافتها مباشرة أثناء الحجز.',
    aEn: 'We arrange a private air-conditioned sedan with a uniformed driver waiting outside Arrivals (Terminals 1, 2, or 3) holding a name board. The drive to Downtown Cairo takes 35–45 minutes and can be added directly during checkout.',
  },
  {
    id: 'airport-delay',
    category: 'airport',
    metaAr: 'مطار القاهرة',
    metaEn: 'Airport & Transit',
    qAr: 'ماذا يحدث إذا تأخرت رحلة الطيران ليلاً؟',
    qEn: 'What happens if my flight is delayed late at night?',
    aAr: 'يتابع فريق الاستقبال رقم رحلتكم المضاف في الطلبات الخاصة لحظياً، ويتم الاحتفاظ بغرفتكم وبانتظار سائق المطار دون أي رسوم إضافية عند تأخر الرحلات.',
    aEn: 'Our 24-hour front desk tracks your submitted flight number in real time. Both your suite assignment and airport driver adjust automatically at no extra waiting fee.',
  },
  {
    id: 'cancellation',
    category: 'payments',
    metaAr: 'الدفع والإلغاء',
    metaEn: 'Payments & Refunds',
    qAr: 'ما هي شروط الإلغاء والتعديل على الحجز؟',
    qEn: 'What are the cancellation and date-modification rules?',
    aAr: 'يمكنك تعديل تواريخ الإقامة أو إلغاء الحجز مجاناً قبل ٤٨ ساعة من تاريخ الوصول عبر بوابة الضيوف مباشرة مع استرداد فوري وفق سياسة الحجز.',
    aEn: 'You can reschedule dates or cancel free of charge up to 48 hours prior to your check-in date directly from the Guest Portal, with immediate room release.',
  },
  {
    id: 'payment-methods',
    category: 'payments',
    metaAr: 'الدفع والإلغاء',
    metaEn: 'Payments & Refunds',
    qAr: 'ما طرق الدفع المقبولة وهل تقبلون الجنيه المصري والدولار؟',
    qEn: 'Which payment cards are accepted, and can I pay in EGP or USD?',
    aAr: 'ندعم بطاقات Visa وMastercard المحلية عبر Paymob والبطاقات الدولية عبر Stripe، إضافة إلى الدفع عند الوصول في مكتب الاستقبال بالجنيه المصري أو الدولار الأمريكي.',
    aEn: 'We accept local Visa/Mastercard via Paymob, international cards via Stripe, and guaranteed Pay-at-Hotel settlement in USD or Egyptian Pounds at the daily central bank rate.',
  },
  {
    id: 'coupons',
    category: 'payments',
    metaAr: 'الخصومات',
    metaEn: 'Payments & Refunds',
    qAr: 'كيف أستخدم رموز الخصم مثل CAIRO15 أو WELCOME20؟',
    qEn: 'How do promo codes like CAIRO15 or WELCOME20 apply?',
    aAr: 'أدخل رمز الخصم في بطاقة ملخص الحجز قبل التأكيد ليتم خصم النسبة أو القيمة الثابتة تلقائياً من إجمالي الغرفة.',
    aEn: 'Enter the promo code in the reservation summary panel prior to confirmation; eligible percentage or fixed discounts apply immediately to your room subtotal.',
  },
  {
    id: 'wifi-work',
    category: 'stay',
    metaAr: 'المرافق والعمل',
    metaEn: 'Check-in & Stay',
    qAr: 'هل يتوفر إنترنت سريع ومكتب للعمل عن بُعد؟',
    qEn: 'Is fiber Wi-Fi reliable enough for video calls and remote work?',
    aAr: 'نعم، كل غرفة مزودة بنقطة اتصال ألياف ضوئية مخصصة ومكتب عمل وإضاءة مريحة، مع نوافذ مزدوجة عازلة لضجيج الشارع.',
    aEn: 'Yes. Each suite has a dedicated fiber access point, writing desk, ergonomic lighting, and acoustic double glazing that isolates Downtown street noise.',
  },
  {
    id: 'breakfast-diet',
    category: 'stay',
    metaAr: 'الإفطار والطعام',
    metaEn: 'Check-in & Stay',
    qAr: 'هل الإفطار حلال وهل تتوفر خيارات نباتية؟',
    qEn: 'Is breakfast included, halal, and vegetarian-friendly?',
    aAr: 'جميع المكونات حلال ١٠٠٪، ويقدم الإفطار المصري الطازج يومياً على التراس من ٠٧:٠٠ حتى ١١:٠٠ صباحاً مع خيارات نباتية غنية ووجبات خالية من الجلوتين عند الطلب.',
    aEn: 'All ingredients are 100% halal. Fresh rooftop breakfast (07:00–11:00) naturally includes vegan/vegetarian Egyptian staples, and gluten-free items can be requested in advance.',
  },
  {
    id: 'id-requirements',
    category: 'policies',
    metaAr: 'اللوائح القانونية',
    metaEn: 'Policies & Safety',
    qAr: 'ما المستندات المطلوبة عند تسجيل الوصول في مصر؟',
    qEn: 'What identification documents are required at check-in?',
    aAr: 'يتطلب القانون المصري إبراز جواز سفر سارٍ للضيوف الأجانب أو بطاقة الرقم القومي للمواطنين المصريين، ووثيقة الزواج عند إقامة الأزواج حاملي الجنسية المصرية وفق اللوائح المحلية.',
    aEn: 'Egyptian hospitality regulations require a valid passport for international visitors or National ID for Egyptian citizens upon check-in.',
  },
  {
    id: 'smoking-safety',
    category: 'policies',
    metaAr: 'الأمان والسياسات',
    metaEn: 'Policies & Safety',
    qAr: 'هل التدخين مسموح داخل الغرف أو على الشرفات؟',
    qEn: 'Is smoking permitted inside rooms or on private balconies?',
    aAr: 'جميع الغرف والأجنحة مخصصة لغير المدخنين بالكامل للحفاظ على نقاء الهواء، مع السماح بالتدخين في المنطقة المخصصة على تراس السطح فقط.',
    aEn: 'All indoor suites are 100% non-smoking. Guests may use designated seating areas on the open rooftop terrace.',
  },
];

export function HelpCenterPage() {
  const { t, locale, settings, setPublicPage } = useApp();
  const [category, setCategory] = useState<FaqCategory>('all');
  const [query, setQuery] = useState('');

  const [lookupRef, setLookupRef] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<PublicBookingLookupDTO | null>(null);

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ENTRIES.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      const question = locale === 'ar' ? item.qAr : item.qEn;
      const answer = locale === 'ar' ? item.aAr : item.aEn;
      return question.toLowerCase().includes(q) || answer.toLowerCase().includes(q);
    }).map((item) => ({
      id: item.id,
      meta: locale === 'ar' ? item.metaAr : item.metaEn,
      question: locale === 'ar' ? item.qAr : item.qEn,
      answer: locale === 'ar' ? item.aAr : item.aEn,
    }));
  }, [category, query, locale]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupLoading(true);
    setLookupError(null);
    setLookupResult(null);
    try {
      const res = await fetch('/api/bookings/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingRef: lookupRef, email: lookupEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLookupError(data.error || 'No matching booking found');
        return;
      }
      setLookupResult(data.booking);
    } catch {
      setLookupError('Unable to check reservation right now');
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <div className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
      <div className="max-w-3xl space-y-3 border-b border-stone-200 dark:border-zinc-800 pb-8">
        <p className="text-xs font-medium text-amber-800 dark:text-amber-400">
          {settings?.brandName ?? 'Midtown Suites Cairo'} · 24/7 Concierge Desk
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-stone-900 dark:text-stone-100 leading-tight">
          {t.pages.helpTitle}
        </h1>
        <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
          {t.pages.helpSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute top-3 start-3 pointer-events-none" />
              <Input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.pages.faqSearchPlaceholder}
                className="ps-9"
              />
            </div>
            {(query || category !== 'all') && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.documents.resetFilters}</span>
              </Button>
            )}
          </div>

          <SegmentedTabs<FaqCategory>
            value={category}
            onChange={setCategory}
            className="flex-wrap"
            items={[
              { value: 'all', label: t.sections.filterAll },
              { value: 'stay', label: locale === 'ar' ? 'الإقامة والغرف' : 'Stay & Rooms' },
              { value: 'airport', label: locale === 'ar' ? 'المطار والمواصلات' : 'Airport & Transit' },
              { value: 'payments', label: locale === 'ar' ? 'الدفع والإلغاء' : 'Payments & Refunds' },
              { value: 'policies', label: locale === 'ar' ? 'اللوائح والأمان' : 'Policies & Safety' },
            ]}
          />

          {filteredFaqs.length > 0 ? (
            <Accordion items={filteredFaqs} />
          ) : (
            <SurfaceCard className="p-8 text-center text-sm text-stone-500">
              {locale === 'ar'
                ? 'لم يتم العثور على أسئلة مطابقة لبحثك. تواصل مع فريق الاستقبال مباشرة.'
                : 'No help articles matched your search. Contact our concierge desk directly.'}
            </SurfaceCard>
          )}
        </div>

        <div className="lg:col-span-4 space-y-6">
          <SurfaceCard className="p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-stone-100">
                {t.pages.lookupTitle}
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                {t.pages.lookupSubtitle}
              </p>
            </div>

            <form onSubmit={handleLookup} className="space-y-3">
              <Field label={t.booking.bookingRef}>
                <Input
                  type="text"
                  required
                  placeholder="MSC-..."
                  value={lookupRef}
                  onChange={(e) => setLookupRef(e.target.value.toUpperCase())}
                  className="font-mono-tabular text-xs"
                />
              </Field>
              <Field label={t.booking.guestEmail}>
                <Input
                  type="email"
                  required
                  placeholder="guest@example.com"
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                />
              </Field>
              <Button type="submit" className="w-full" loading={lookupLoading}>
                {t.pages.lookupButton}
              </Button>
            </form>

            {lookupError && (
              <p className="text-xs text-red-700 dark:text-red-400 pt-1">{lookupError}</p>
            )}

            {lookupResult && (
              <div className="pt-4 border-t border-stone-200 dark:border-zinc-800 space-y-2.5 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular font-semibold">{lookupResult.bookingRef}</span>
                  <StatusText status={lookupResult.status} />
                </div>
                <p className="font-medium text-stone-900 dark:text-stone-100">
                  {pickLocalized(lookupResult.roomTypeName, locale)} · #{lookupResult.roomNumber ?? 'TBA'}
                </p>
                <p className="text-stone-600 dark:text-stone-400">
                  {lookupResult.checkIn} → {lookupResult.checkOut} · {lookupResult.guestsCount}{' '}
                  {t.common.guestsUnit}
                </p>
                <p className="font-semibold text-amber-800 dark:text-amber-400">
                  ${lookupResult.totalPriceUsd}
                </p>
                <div className="pt-2 flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => downloadBookingFolioPdf(lookupResult, settings)}
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>{t.documents.downloadPdf}</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => triggerBookingReceiptPrint(lookupResult)}
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{t.documents.printReceipt}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setLookupRef('');
                      setLookupEmail('');
                      setLookupResult(null);
                      setLookupError(null);
                    }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.documents.reset}</span>
                  </Button>
                </div>
              </div>
            )}
          </SurfaceCard>

          <SurfaceCard className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-semibold text-sm">
              <HelpCircle className="w-4 h-4 text-amber-700 dark:text-amber-400" />
              <span>{t.sections.contactTitle}</span>
            </div>
            <div className="space-y-2 text-xs text-stone-600 dark:text-stone-400 tabular-nums">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span>{settings?.contactPhone ?? '+20 2 2395 0100'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span>{settings?.contactEmail ?? 'concierge@midtownsuites.example'}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" className="flex-1" onClick={() => setPublicPage('contact')}>
                {t.nav.contact}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPublicPage('policies')}>
                {t.nav.policies}
              </Button>
            </div>
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}
