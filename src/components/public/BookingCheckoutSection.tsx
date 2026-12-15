import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, CreditCard, FileDown, Lock, Plane, Printer, RotateCcw, Tag, Users } from 'lucide-react';
import { useApp } from '../../contexts/AppContext.tsx';
import { pickLocalized } from '../../i18n/translations.ts';
import { downloadBookingFolioPdf } from '../../lib/documents.ts';
import { authFetch } from '../../lib/firebase.ts';
import type { BookingDTO, RoomTypeDTO } from '../../types/hotel.ts';
import { SafeImage } from '../shared/FacilityIcon.tsx';
import { triggerBookingReceiptPrint } from '../shared/PrintReceiptHost.tsx';
import {
  Button,
  DatePicker,
  Dropdown,
  Field,
  Input,
  NumberStepper,
  SurfaceCard,
  Textarea,
} from '../ui/index.ts';

interface BookingCheckoutSectionProps {
  selectedRoom: RoomTypeDTO | null;
  onSelectRoom: (room: RoomTypeDTO) => void;
}

const PAYMENT_OPTIONS = [
  { value: 'PAYMOB_CARD', label: 'Paymob (Visa / Mastercard Egypt)' },
  { value: 'STRIPE_CARD', label: 'Stripe International Card' },
  { value: 'PAY_AT_HOTEL', label: 'Guarantee Card · Pay at Front Desk' },
];

const ARRIVAL_OPTIONS = [
  { value: '12:00 – 15:00 (Early Drop-off)', label: '12:00 – 15:00 (Early Drop-off)' },
  { value: '15:00 – 18:00 (Standard)', label: '15:00 – 18:00 (Standard)' },
  { value: '18:00 – 21:00 (Evening)', label: '18:00 – 21:00 (Evening)' },
  { value: '21:00 – 02:00 (Late Night)', label: '21:00 – 02:00 (Late Night)' },
];

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function BookingCheckoutSection({ selectedRoom, onSelectRoom }: BookingCheckoutSectionProps) {
  const {
    t,
    locale,
    roomTypes,
    settings,
    checkIn,
    checkOut,
    guests,
    setSearchParams,
    pendingSpecialRequest,
    setPendingSpecialRequest,
    pendingAirportTransfer,
    setPendingAirportTransfer,
    dbUser,
    signIn,
    setPortal,
    refreshCatalog,
    notify,
  } = useApp();

  const activeRoom = selectedRoom ?? roomTypes[0] ?? null;

  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [arrivalTime, setArrivalTime] = useState(ARRIVAL_OPTIONS[1].value);
  const [airportTransfer, setAirportTransfer] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [discountUsd, setDiscountUsd] = useState(0);
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [paymentProvider, setPaymentProvider] = useState('PAYMOB_CARD');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingDTO | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    if (dbUser) {
      setGuestName((prev) => prev || dbUser.fullName || '');
      setGuestEmail((prev) => prev || dbUser.email || '');
      setGuestPhone((prev) => prev || dbUser.phone || '');
    }
  }, [dbUser]);

  useEffect(() => {
    if (pendingSpecialRequest) {
      setSpecialRequests((prev) =>
        prev.includes(pendingSpecialRequest)
          ? prev
          : prev
            ? `${prev} · ${pendingSpecialRequest}`
            : pendingSpecialRequest,
      );
      setPendingSpecialRequest('');
    }
  }, [pendingSpecialRequest, setPendingSpecialRequest]);

  useEffect(() => {
    if (pendingAirportTransfer) {
      setAirportTransfer(true);
      setPendingAirportTransfer(false);
    }
  }, [pendingAirportTransfer, setPendingAirportTransfer]);

  const nights = (() => {
    const start = new Date(`${checkIn}T00:00:00Z`).getTime();
    const end = new Date(`${checkOut}T00:00:00Z`).getTime();
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 1;
    return Math.round((end - start) / (1000 * 60 * 60 * 24));
  })();

  const nightly = activeRoom ? activeRoom.effectivePriceUsd ?? activeRoom.basePriceUsd : 0;
  const subtotalUsd = Math.round(nightly * nights * 100) / 100;
  const transferFeeUsd = airportTransfer ? settings?.airportTransferFeeUsd ?? 35 : 0;
  const totalUsd = Math.max(
    0,
    Math.round((subtotalUsd + transferFeeUsd - discountUsd) * 100) / 100,
  );

  const applyPromoCodeValue = async (codeToApply: string) => {
    if (!codeToApply.trim()) return;
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: codeToApply.trim(), subtotalUsd }),
      });
      const data = await res.json();
      if (data.valid) {
        setDiscountUsd(data.discountUsd);
        setAppliedPromo(codeToApply.trim().toUpperCase());
        setPromoCode(codeToApply.trim().toUpperCase());
        notify(locale === 'ar' ? 'تم تطبيق كود الخصم' : 'Promo code applied', 'success');
      } else {
        setDiscountUsd(0);
        setAppliedPromo(null);
        notify(locale === 'ar' ? 'كود الخصم غير صالح' : data.message || 'Invalid coupon', 'error');
      }
    } catch {
      notify('Unable to validate promo code', 'error');
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom) return;
    if (!dbUser) {
      await signIn();
      return;
    }

    setSubmitting(true);
    try {
      const res = await authFetch('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          roomTypeId: activeRoom.id,
          checkIn,
          checkOut,
          guestsCount: Math.min(guests, activeRoom.capacity),
          guestName,
          guestEmail,
          guestPhone,
          specialRequests,
          couponCode: appliedPromo ?? undefined,
          paymentProvider,
          airportTransfer,
          arrivalTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Booking failed', 'error');
        return;
      }
      setConfirmedBooking(data.booking);
      await refreshCatalog(checkIn, checkOut, guests);
      notify(t.booking.confirmedTitle, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Booking error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetCheckoutForm = () => {
    setSpecialRequests('');
    setArrivalTime(ARRIVAL_OPTIONS[1].value);
    setAirportTransfer(false);
    setPromoCode('');
    setDiscountUsd(0);
    setAppliedPromo(null);
    setPaymentProvider('PAYMOB_CARD');
    setGuestPhone(dbUser?.phone ?? '');
    notify(t.documents.resetForm, 'info');
  };

  if (!activeRoom) return null;

  return (
    <section
      id="booking-checkout"
      className="bg-stone-100/80 dark:bg-zinc-900/50 border-y border-stone-200 dark:border-zinc-800 py-16 sm:py-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
              {t.booking.title}
            </h2>
            <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 tabular-nums">
              {checkIn} → {checkOut} · {nights} {t.booking.nights} · {guests} {t.common.guestsUnit}
            </p>
          </div>

          <Dropdown<number>
            className="w-full sm:w-80"
            align="end"
            value={activeRoom.id}
            onChange={(id) => {
              const found = roomTypes.find((r) => r.id === id);
              if (found) {
                onSelectRoom(found);
                setConfirmedBooking(null);
              }
            }}
            options={roomTypes.map((r) => ({
              value: r.id,
              label: pickLocalized(r.name, locale),
              hint: `$${r.effectivePriceUsd ?? r.basePriceUsd} ${t.sections.perNight}`,
            }))}
            ariaLabel={t.sections.selectRoom}
          />
        </div>

        {confirmedBooking ? (
          <SurfaceCard className="border-emerald-700/30 p-8 max-w-2xl mx-auto text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h3 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
              {t.booking.confirmedTitle}
            </h3>
            <p className="text-sm text-stone-600 dark:text-stone-400">
              {t.booking.bookingRef}:{' '}
              <span className="font-mono-tabular font-semibold text-stone-900 dark:text-stone-100">
                {confirmedBooking.bookingRef}
              </span>
            </p>
            <div className="text-sm text-stone-600 dark:text-stone-300 tabular-nums space-y-1">
              <p>
                {pickLocalized(confirmedBooking.roomTypeName, locale)} · #{confirmedBooking.roomNumber}
              </p>
              <p>
                {confirmedBooking.checkIn} → {confirmedBooking.checkOut} · ${confirmedBooking.totalPriceUsd}
              </p>
              {confirmedBooking.specialRequests && (
                <p className="text-xs text-stone-500 pt-1">{confirmedBooking.specialRequests}</p>
              )}
            </div>
            <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
              <Button onClick={() => setPortal('guest')}>{t.booking.manageInPortal}</Button>
              <Button
                variant="outline"
                onClick={() => downloadBookingFolioPdf(confirmedBooking, settings)}
              >
                <FileDown className="w-4 h-4" />
                <span>{t.documents.downloadPdf}</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => triggerBookingReceiptPrint(confirmedBooking)}
              >
                <Printer className="w-4 h-4" />
                <span>{t.documents.printReceipt}</span>
              </Button>
              <Button variant="outline" onClick={() => setConfirmedBooking(null)}>
                {t.nav.bookNow}
              </Button>
            </div>
          </SurfaceCard>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <SurfaceCard className="lg:col-span-2 p-6">
              <form onSubmit={handleConfirm} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-stone-200 dark:border-zinc-800">
                  <Field label={t.hero.checkIn} icon={<Calendar className="w-3.5 h-3.5" />}>
                    <DatePicker
                      size="sm"
                      value={checkIn}
                      minDate={todayIso}
                      rangeStart={checkIn}
                      rangeEnd={checkOut}
                      locale={locale}
                      onChange={(nextIn) => {
                        const nextOut = checkOut <= nextIn ? addDays(nextIn, 1) : checkOut;
                        setSearchParams(nextIn, nextOut, guests);
                      }}
                      ariaLabel={t.hero.checkIn}
                    />
                  </Field>
                  <Field label={t.hero.checkOut} icon={<Calendar className="w-3.5 h-3.5" />}>
                    <DatePicker
                      size="sm"
                      value={checkOut}
                      minDate={addDays(checkIn, 1)}
                      rangeStart={checkIn}
                      rangeEnd={checkOut}
                      locale={locale}
                      onChange={(nextOut) => setSearchParams(checkIn, nextOut, guests)}
                      ariaLabel={t.hero.checkOut}
                    />
                  </Field>
                  <Field label={t.hero.guests} icon={<Users className="w-3.5 h-3.5" />}>
                    <NumberStepper
                      size="sm"
                      className="w-full"
                      min={1}
                      max={activeRoom.capacity}
                      value={Math.min(guests, activeRoom.capacity)}
                      onChange={(g) => setSearchParams(checkIn, checkOut, g)}
                      ariaLabel={t.hero.guests}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label={t.booking.guestName}>
                    <Input
                      type="text"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                    />
                  </Field>

                  <Field label={t.booking.guestEmail}>
                    <Input
                      type="email"
                      required
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field label={t.booking.guestPhone}>
                    <Input
                      type="tel"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="+20 100 000 0000"
                      className="tabular-nums"
                    />
                  </Field>

                  <Field label={t.booking.arrivalTime}>
                    <Dropdown
                      className="w-full"
                      value={arrivalTime}
                      onChange={setArrivalTime}
                      options={ARRIVAL_OPTIONS}
                      ariaLabel={t.booking.arrivalTime}
                    />
                  </Field>

                  <Field label={t.booking.paymentMethod}>
                    <Dropdown
                      className="w-full"
                      value={paymentProvider}
                      onChange={setPaymentProvider}
                      options={PAYMENT_OPTIONS}
                      ariaLabel={t.booking.paymentMethod}
                    />
                  </Field>
                </div>

                <button
                  type="button"
                  onClick={() => setAirportTransfer((v) => !v)}
                  className={`w-full p-3.5 rounded-lg border text-start flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    airportTransfer
                      ? 'border-amber-700 bg-amber-50/70 dark:bg-amber-950/25'
                      : 'border-stone-200 dark:border-zinc-800 hover:bg-stone-50 dark:hover:bg-zinc-800/40'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Plane className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-sm font-medium block text-stone-900 dark:text-stone-100">
                        {t.booking.airportTransfer}
                      </span>
                      <span className="text-xs text-stone-500 dark:text-stone-400">
                        Terminal 1 / 2 / 3 Meet & Greet · 24/7
                      </span>
                    </div>
                  </div>
                  <span className="text-sm font-semibold tabular-nums text-amber-800 dark:text-amber-400 shrink-0">
                    +${settings?.airportTransferFeeUsd ?? 35}
                  </span>
                </button>

                <Field label={t.booking.specialRequests}>
                  <Textarea
                    rows={3}
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder={t.booking.flightNumber}
                  />
                </Field>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-stone-200 dark:border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                      <Lock className="w-3.5 h-3.5" />
                      <span>TLS Encrypted · Instant Confirmation</span>
                    </div>
                    {(specialRequests || airportTransfer || appliedPromo) && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleResetCheckoutForm}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{t.documents.resetForm}</span>
                      </Button>
                    )}
                  </div>

                  {dbUser ? (
                    <Button
                      type="submit"
                      size="lg"
                      loading={submitting}
                      disabled={(activeRoom.availableRoomsCount ?? 0) === 0}
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>{submitting ? t.common.loading : t.booking.confirmBooking}</span>
                    </Button>
                  ) : (
                    <Button variant="secondary" size="lg" onClick={signIn}>
                      {t.booking.signInToBook}
                    </Button>
                  )}
                </div>
              </form>
            </SurfaceCard>

            <SurfaceCard className="p-5 space-y-4">
              <div className="aspect-[16/10] rounded-lg overflow-hidden bg-stone-100 dark:bg-zinc-800">
                <SafeImage
                  src={activeRoom.imageUrl}
                  alt={pickLocalized(activeRoom.name, locale)}
                  className="w-full h-full object-cover"
                />
              </div>

              <div>
                <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                  {pickLocalized(activeRoom.name, locale)}
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
                  {activeRoom.sizeM2} {t.common.sqm} · {pickLocalized(activeRoom.bedConfig, locale)}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-stone-400 absolute top-3 start-3 pointer-events-none" />
                    <Input
                      type="text"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      placeholder={t.booking.promoPlaceholder}
                      className="ps-8 text-xs"
                    />
                  </div>
                  <Button variant="outline" onClick={() => applyPromoCodeValue(promoCode)}>
                    {t.booking.applyPromo}
                  </Button>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-stone-500 dark:text-stone-400">
                  <button
                    type="button"
                    onClick={() => applyPromoCodeValue('CAIRO15')}
                    className="hover:text-amber-700 dark:hover:text-amber-400 underline cursor-pointer"
                  >
                    CAIRO15 (-15%)
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => applyPromoCodeValue('WELCOME20')}
                    className="hover:text-amber-700 dark:hover:text-amber-400 underline cursor-pointer"
                  >
                    WELCOME20 (-$20)
                  </button>
                </div>
              </div>

              <div className="border-t border-stone-200 dark:border-zinc-800 pt-4 space-y-2 text-sm tabular-nums">
                <div className="flex justify-between text-stone-600 dark:text-stone-400">
                  <span>
                    ${nightly} × {nights} {t.booking.nights}
                  </span>
                  <span>${subtotalUsd}</span>
                </div>
                {airportTransfer && (
                  <div className="flex justify-between text-stone-600 dark:text-stone-400">
                    <span>{t.booking.airportTransfer}</span>
                    <span>+${transferFeeUsd}</span>
                  </div>
                )}
                {discountUsd > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>
                      {t.booking.discount} ({appliedPromo})
                    </span>
                    <span>-${discountUsd}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-semibold text-stone-900 dark:text-stone-100 pt-2 border-t border-stone-200 dark:border-zinc-800">
                  <span>{t.booking.total}</span>
                  <span>${totalUsd}</span>
                </div>
              </div>
            </SurfaceCard>
          </div>
        )}
      </div>
    </section>
  );
}
