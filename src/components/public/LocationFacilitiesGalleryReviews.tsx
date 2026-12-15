import { useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../../contexts/AppContext.tsx';
import { pickLocalized } from '../../i18n/translations.ts';
import { FacilityIcon, SafeImage } from '../shared/FacilityIcon.tsx';
import { Button, Input, Lightbox, SurfaceCard, Textarea } from '../ui/index.ts';

const CAIRO_LANDMARKS = [
  { id: 'hotel', nameAr: 'Midtown Suites Cairo', nameEn: 'Midtown Suites Cairo', dist: '0 m', x: 48, y: 52, isHotel: true },
  { id: 'tahrir', nameAr: 'ميدان التحرير', nameEn: 'Tahrir Square', dist: '450 m · 5 min walk', x: 35, y: 58 },
  { id: 'museum', nameAr: 'المتحف المصري', nameEn: 'Egyptian Museum', dist: '550 m · 6 min walk', x: 30, y: 42 },
  { id: 'tower', nameAr: 'برج القاهرة', nameEn: 'Cairo Tower', dist: '1.4 km · 5 min drive', x: 16, y: 48 },
  { id: 'azhar', nameAr: 'جامع الأزهر', nameEn: 'Al-Azhar Mosque', dist: '2.8 km · 10 min drive', x: 78, y: 44 },
  { id: 'tulun', nameAr: 'جامع ابن طولون', nameEn: 'Mosque of Ibn Tulun', dist: '3.1 km · 12 min drive', x: 64, y: 78 },
];

export function LocationFacilitiesGalleryReviews() {
  const {
    t,
    locale,
    dir,
    amenities,
    mediaAssets,
    reviews,
    contentPages,
    settings,
    setPublicPage,
    notify,
  } = useApp();
  const [selectedLandmark, setSelectedLandmark] = useState(CAIRO_LANDMARKS[1]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const [contactForm, setContactForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [sendingContact, setSendingContact] = useState(false);

  const aboutPage = contentPages.find((p) => p.slug === 'about');
  const ArrowIcon = dir === 'rtl' ? ArrowLeft : ArrowRight;

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '9.5';

  const categoryScores =
    reviews.length > 0
      ? {
          cleanliness: (reviews.reduce((s, r) => s + r.cleanlinessScore, 0) / reviews.length).toFixed(1),
          location: (reviews.reduce((s, r) => s + r.locationScore, 0) / reviews.length).toFixed(1),
          staff: (reviews.reduce((s, r) => s + r.staffScore, 0) / reviews.length).toFixed(1),
          breakfast: (reviews.reduce((s, r) => s + r.breakfastScore, 0) / reviews.length).toFixed(1),
        }
      : null;

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingContact(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm),
      });
      if (!res.ok) {
        const err = await res.json();
        notify(err.error || 'Failed to send inquiry', 'error');
        return;
      }
      setContactForm({ fullName: '', email: '', phone: '', subject: '', message: '' });
      notify(
        locale === 'ar'
          ? 'تم استلام رسالتك وسيتواصل معك فريق الكونسيرج'
          : 'Inquiry sent to our concierge desk',
        'success',
      );
    } catch {
      notify('Network error while sending inquiry', 'error');
    } finally {
      setSendingContact(false);
    }
  };

  return (
    <>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 border-b border-stone-200 dark:border-zinc-800">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100 leading-tight">
              {aboutPage ? pickLocalized(aboutPage.title, locale) : t.sections.whyTitle}
            </h2>
            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
              {aboutPage ? pickLocalized(aboutPage.body, locale) : ''}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button variant="outline" size="sm" onClick={() => setPublicPage('dining')}>
                <span>{t.nav.dining}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPublicPage('help')}>
                <span>{t.nav.help}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
            {t.sections.whyItems.map((item) => (
              <SurfaceCard key={item.title} className="p-5 space-y-2">
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  {item.desc}
                </p>
              </SurfaceCard>
            ))}
          </div>
        </div>
      </section>

      <section id="facilities" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100 mb-8">
          {t.sections.facilitiesTitle}
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {amenities.map((am) => (
            <SurfaceCard key={am.id} className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-stone-100 dark:bg-zinc-800 text-amber-800 dark:text-amber-400 shrink-0">
                <FacilityIcon name={am.icon} className="w-5 h-5" />
              </div>
              <span className="text-xs sm:text-sm font-medium text-stone-800 dark:text-stone-200">
                {pickLocalized(am.name, locale)}
              </span>
            </SurfaceCard>
          ))}
        </div>
      </section>

      <section
        id="location"
        className="bg-stone-100/70 dark:bg-zinc-900/40 border-y border-stone-200 dark:border-zinc-800 py-16 sm:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
                {t.sections.locationTitle}
              </h2>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                {settings ? pickLocalized(settings.address, locale) : ''}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setPublicPage('explore')}>
              <span>{t.nav.explore}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 relative min-h-[340px] rounded-xl border border-stone-200 dark:border-zinc-800 bg-stone-200/70 dark:bg-zinc-900 overflow-hidden">
              <svg viewBox="0 0 100 100" className="w-full h-full min-h-[340px]" preserveAspectRatio="none">
                <path
                  d="M 22 0 Q 26 45 18 100"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-sky-200/70 dark:text-sky-950/70"
                />
                <line x1="0" y1="52" x2="100" y2="48" stroke="currentColor" strokeWidth="0.8" className="text-stone-400/50 dark:text-zinc-700" />
                <line x1="36" y1="0" x2="34" y2="100" stroke="currentColor" strokeWidth="0.8" className="text-stone-400/50 dark:text-zinc-700" />
                <line x1="48" y1="0" x2="54" y2="100" stroke="currentColor" strokeWidth="0.6" className="text-stone-400/40 dark:text-zinc-700" />
                <circle cx="35" cy="58" r="4" fill="none" stroke="currentColor" strokeWidth="0.8" className="text-stone-400 dark:text-zinc-600" />
              </svg>

              {CAIRO_LANDMARKS.map((lm) => {
                const active = selectedLandmark.id === lm.id;
                return (
                  <button
                    key={lm.id}
                    type="button"
                    onClick={() => setSelectedLandmark(lm)}
                    style={{ left: `${lm.x}%`, top: `${lm.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-transform cursor-pointer shadow-sm ${
                      lm.isHotel
                        ? 'bg-amber-700 text-white scale-105'
                        : active
                          ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-zinc-900'
                          : 'bg-white dark:bg-zinc-800 text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-zinc-700'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">
                      {locale === 'ar' ? lm.nameAr : lm.nameEn}
                    </span>
                  </button>
                );
              })}
            </div>

            <SurfaceCard className="lg:col-span-5 p-5 flex flex-col justify-between gap-4">
              <div className="divide-y divide-stone-100 dark:divide-zinc-800">
                {CAIRO_LANDMARKS.filter((l) => !l.isHotel).map((lm) => {
                  const isSel = selectedLandmark.id === lm.id;
                  return (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => setSelectedLandmark(lm)}
                      className={`w-full py-3 px-2 flex items-center justify-between text-start transition-colors rounded cursor-pointer ${
                        isSel ? 'bg-stone-50 dark:bg-zinc-800/70' : 'hover:bg-stone-50 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <span className="text-sm font-medium text-stone-900 dark:text-stone-100">
                        {locale === 'ar' ? lm.nameAr : lm.nameEn}
                      </span>
                      <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                        {lm.dist}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 border-t border-stone-100 dark:border-zinc-800 pt-3">
                {locale === 'ar' ? selectedLandmark.nameAr : selectedLandmark.nameEn} —{' '}
                {selectedLandmark.dist}
              </p>
            </SurfaceCard>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100 mb-8">
          {t.sections.galleryTitle}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {mediaAssets.map((asset, i) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => setLightboxIndex(i)}
              className={`group relative overflow-hidden rounded-xl border border-stone-200 dark:border-zinc-800 bg-stone-100 dark:bg-zinc-900 text-start cursor-pointer ${
                i === 0 ? 'sm:col-span-2 aspect-[16/9]' : 'aspect-[4/3]'
              }`}
            >
              <SafeImage
                src={asset.url}
                alt={pickLocalized(asset.altText, locale)}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/75 to-transparent text-white text-xs sm:text-sm font-medium">
                {pickLocalized(asset.altText, locale)}
              </div>
            </button>
          ))}
        </div>
      </section>

      <section
        id="reviews"
        className="bg-stone-100/70 dark:bg-zinc-900/40 border-y border-stone-200 dark:border-zinc-800 py-16 sm:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
              {t.sections.reviewsTitle}
            </h2>
            <div className="flex items-center gap-3 tabular-nums">
              <Star className="w-5 h-5 text-amber-600 fill-amber-600" />
              <span className="text-2xl font-semibold text-stone-900 dark:text-stone-100">
                {avgRating} / 10
              </span>
              <span className="text-xs text-stone-500 dark:text-stone-400">
                ({reviews.length})
              </span>
            </div>
          </div>

          {categoryScores && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
              {[
                { label: locale === 'ar' ? 'النظافة' : 'Cleanliness', val: categoryScores.cleanliness },
                { label: locale === 'ar' ? 'الموقع' : 'Location', val: categoryScores.location },
                { label: locale === 'ar' ? 'الضيافة والموظفون' : 'Staff', val: categoryScores.staff },
                { label: locale === 'ar' ? 'الإفطار' : 'Breakfast', val: categoryScores.breakfast },
              ].map((s) => (
                <SurfaceCard key={s.label} className="p-4 flex items-center justify-between text-xs sm:text-sm tabular-nums">
                  <span className="text-stone-600 dark:text-stone-400">{s.label}</span>
                  <span className="font-semibold text-amber-800 dark:text-amber-400">{s.val}</span>
                </SurfaceCard>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reviews.map((rev, idx) => (
              <motion.article
                key={rev.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.22, delay: idx * 0.05 }}
                className="p-6 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                      {rev.authorName}
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {rev.country} · {rev.createdAt.slice(0, 10)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-amber-800 dark:text-amber-400 tabular-nums">
                    {rev.rating}/10
                  </span>
                </div>
                <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                  {rev.comment}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
              {t.sections.contactTitle}
            </h2>
            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
              {t.sections.contactSubtitle}
            </p>
            <div className="pt-4 space-y-2 text-sm text-stone-700 dark:text-stone-300 tabular-nums">
              <p>{settings?.contactEmail}</p>
              <p>{settings?.contactPhone}</p>
              <p>{settings ? pickLocalized(settings.address, locale) : ''}</p>
            </div>
          </div>

          <SurfaceCard className="lg:col-span-7 p-6">
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  type="text"
                  required
                  placeholder={t.booking.guestName}
                  value={contactForm.fullName}
                  onChange={(e) => setContactForm((p) => ({ ...p, fullName: e.target.value }))}
                />
                <Input
                  type="email"
                  required
                  placeholder={t.booking.guestEmail}
                  value={contactForm.email}
                  onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  type="tel"
                  placeholder={t.booking.guestPhone}
                  value={contactForm.phone}
                  onChange={(e) => setContactForm((p) => ({ ...p, phone: e.target.value }))}
                />
                <Input
                  type="text"
                  required
                  placeholder="Subject / Airport Transfer / Group Inquiry"
                  value={contactForm.subject}
                  onChange={(e) => setContactForm((p) => ({ ...p, subject: e.target.value }))}
                />
              </div>
              <Textarea
                rows={4}
                required
                placeholder={t.booking.specialRequests}
                value={contactForm.message}
                onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
              />
              <Button type="submit" variant="secondary" loading={sendingContact}>
                {sendingContact ? t.common.loading : t.common.send}
              </Button>
            </form>
          </SurfaceCard>
        </div>
      </section>

      <Lightbox
        slides={mediaAssets.map((a) => ({
          url: a.url,
          caption: pickLocalized(a.altText, locale),
        }))}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
      />
    </>
  );
}
