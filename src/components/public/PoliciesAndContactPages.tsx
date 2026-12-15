import { useState } from 'react';
import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useApp } from '../../contexts/AppContext.tsx';
import { pickLocalized } from '../../i18n/translations.ts';
import {
  Button,
  DataTable,
  DatePicker,
  Dropdown,
  Field,
  Input,
  NumberStepper,
  SurfaceCard,
  Textarea,
} from '../ui/index.ts';

export function PoliciesPageView() {
  const { t, locale, contentPages, settings, setPortal } = useApp();
  const policiesContent = contentPages.find((p) => p.slug === 'policies');

  const rateRules = [
    {
      id: 'flex',
      tier: locale === 'ar' ? 'الحجز المرن المباشر' : 'Flexible Direct Rate',
      window: locale === 'ar' ? 'حتى ٤٨ ساعة قبل الوصول' : 'Up to 48 hours before arrival',
      fee: locale === 'ar' ? 'إلغاء مجاني ١٠٠٪' : '100% Free Cancellation',
    },
    {
      id: 'late',
      tier: locale === 'ar' ? 'الإلغاء المتأخر أو عدم الحضور' : 'Late Cancellation / No-Show',
      window: locale === 'ar' ? 'أقل من ٤٨ ساعة' : 'Within 48 hours of check-in',
      fee: locale === 'ar' ? 'رسوم الليلة الأولى' : 'First night charge',
    },
    {
      id: 'early',
      tier: locale === 'ar' ? 'الوصول المبكر / المغادرة المتأخرة' : 'Early Check-in / Late Check-out',
      window: '09:00 – 15:00 / 11:00 – 16:00',
      fee: locale === 'ar' ? 'مجاني حسب التوافر أو ٥٠٪' : 'Subject to availability / 50% half-day',
    },
  ];

  return (
    <div className="pt-24 pb-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      <div className="space-y-3 border-b border-stone-200 dark:border-zinc-800 pb-8">
        <p className="text-xs font-medium text-amber-800 dark:text-amber-400">
          {settings?.brandName ?? 'Midtown Suites Cairo'}
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-stone-900 dark:text-stone-100 leading-tight">
          {policiesContent ? pickLocalized(policiesContent.title, locale) : t.pages.policiesTitle}
        </h1>
        <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
          {t.pages.policiesSubtitle}
        </p>
      </div>

      <SurfaceCard className="p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
          {locale === 'ar' ? 'القواعد الأساسية للإقامة' : 'Core House Guidelines'}
        </h2>
        <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">
          {policiesContent ? pickLocalized(policiesContent.body, locale) : ''}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-stone-200 dark:border-zinc-800 text-xs tabular-nums">
          <div>
            <span className="text-stone-500 block">Check-in</span>
            <span className="font-semibold text-sm">{settings?.checkInTime ?? '15:00'}</span>
          </div>
          <div>
            <span className="text-stone-500 block">Check-out</span>
            <span className="font-semibold text-sm">{settings?.checkOutTime ?? '11:00'}</span>
          </div>
          <div>
            <span className="text-stone-500 block">Quiet Hours</span>
            <span className="font-semibold text-sm">22:30 – 07:30</span>
          </div>
        </div>
      </SurfaceCard>

      <div className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
          {locale === 'ar' ? 'جدول الإلغاء والتعديلات' : 'Cancellation & Flexibility Schedule'}
        </h2>
        <DataTable
          rows={rateRules}
          rowKey={(r) => r.id}
          columns={[
            {
              key: 'tier',
              header: locale === 'ar' ? 'الفئة' : 'Rate Tier',
              render: (r) => <span className="font-semibold">{r.tier}</span>,
            },
            {
              key: 'window',
              header: locale === 'ar' ? 'الفترة الزمنية' : 'Notice Window',
              render: (r) => r.window,
            },
            {
              key: 'fee',
              header: locale === 'ar' ? 'الشروط' : 'Policy',
              render: (r) => <span className="text-amber-800 dark:text-amber-400 font-medium">{r.fee}</span>,
            },
          ]}
        />
      </div>

      <SurfaceCard className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-semibold text-stone-900 dark:text-stone-100">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>{t.common.privacyTitle}</span>
          </div>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400">
            {locale === 'ar'
              ? 'يمكنك تعديل ملفك أو طلب محو كافة البيانات الشخصية في أي وقت من بوابة الضيوف. تستخدم خرائط وسط القاهرة خدمات خرائط جوجل وتخضع لشروط الخدمة الإضافية لخرائط جوجل وسياسة خصوصية جوجل.'
              : 'You retain full GDPR control to edit your personal record or permanently erase your account from the Guest Portal. Interactive Cairo map features integrate Google Maps and are subject to the Google Maps Additional Terms of Service and Google Privacy Policy.'}
          </p>
        </div>
        <Button variant="outline" onClick={() => setPortal('guest')}>
          {t.portals.guestPortal}
        </Button>
      </SurfaceCard>
    </div>
  );
}

export function ContactPageView() {
  const { t, locale, settings, notify } = useApp();
  const [inquiryType, setInquiryType] = useState('General Concierge Question');
  const [preferredDate, setPreferredDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [roomsCount, setRoomsCount] = useState(1);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    message: '',
  });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const subject = `${inquiryType} (${roomsCount} rooms · ${preferredDate})`;
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          subject,
          message: form.message,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        notify(err.error || 'Failed to send inquiry', 'error');
        return;
      }
      setForm({ fullName: '', email: '', phone: '', message: '' });
      notify(
        locale === 'ar'
          ? 'تم إرسال طلبك بنجاح إلى مكتب الكونسيرج'
          : 'Your request has been logged with our concierge desk',
        'success',
      );
    } catch {
      notify('Network error sending inquiry', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-amber-800 dark:text-amber-400">
              {settings?.brandName ?? 'Midtown Suites Cairo'}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-stone-900 dark:text-stone-100 leading-tight">
              {t.sections.contactTitle}
            </h1>
            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
              {t.sections.contactSubtitle}
            </p>
          </div>

          <SurfaceCard className="p-6 space-y-4 text-sm text-stone-700 dark:text-stone-300 tabular-nums">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-amber-700 dark:text-amber-400 mt-0.5 shrink-0" />
              <span>{settings ? pickLocalized(settings.address, locale) : ''}</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
              <span>{settings?.contactPhone ?? '+20 2 2395 0100'}</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
              <span>{settings?.contactEmail ?? 'concierge@midtownsuites.example'}</span>
            </div>
          </SurfaceCard>
        </div>

        <SurfaceCard className="lg:col-span-7 p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label={locale === 'ar' ? 'نوع الطلب' : 'Inquiry Type'}>
                <Dropdown
                  className="w-full"
                  value={inquiryType}
                  onChange={setInquiryType}
                  options={[
                    { value: 'General Concierge Question', label: locale === 'ar' ? 'استفسار عام' : 'General Concierge Question' },
                    { value: 'Airport Transfer Request', label: locale === 'ar' ? 'توصيل مطار القاهرة' : 'Airport Transfer Request' },
                    { value: 'Group / Delegation Booking', label: locale === 'ar' ? 'حجز مجموعات ووفود' : 'Group / Delegation Booking' },
                    { value: 'Corporate Long Stay', label: locale === 'ar' ? 'إقامة شركات طويلة' : 'Corporate Long Stay' },
                  ]}
                  ariaLabel="Inquiry type"
                />
              </Field>
              <Field label={locale === 'ar' ? 'تاريخ الوصول التقديري' : 'Preferred Arrival'}>
                <DatePicker
                  value={preferredDate}
                  onChange={setPreferredDate}
                  locale={locale}
                  ariaLabel="Preferred arrival date"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label={t.booking.guestName} className="sm:col-span-2">
                <Input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                />
              </Field>
              <Field label={locale === 'ar' ? 'عدد الغرف' : 'Rooms Needed'}>
                <NumberStepper
                  className="w-full"
                  min={1}
                  max={16}
                  value={roomsCount}
                  onChange={setRoomsCount}
                  ariaLabel="Rooms needed"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label={t.booking.guestEmail}>
                <Input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                />
              </Field>
              <Field label={t.booking.guestPhone}>
                <Input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                />
              </Field>
            </div>

            <Field label={t.booking.specialRequests}>
              <Textarea
                rows={4}
                required
                value={form.message}
                onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              />
            </Field>

            <Button type="submit" variant="secondary" size="lg" loading={sending}>
              {sending ? t.common.loading : t.common.send}
            </Button>
          </form>
        </SurfaceCard>
      </div>
    </div>
  );
}
