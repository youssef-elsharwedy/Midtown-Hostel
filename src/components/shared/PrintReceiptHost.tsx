import { useEffect, useState } from 'react';
import { useApp } from '../../contexts/AppContext.tsx';
import { pickLocalized } from '../../i18n/translations.ts';
import { calculateNights } from '../../lib/documents.ts';
import type {
  AdminOverviewDTO,
  BookingDTO,
  HotelSettingsDTO,
  PublicBookingLookupDTO,
} from '../../types/hotel.ts';

type PrintJob =
  | {
      kind: 'receipt';
      booking: BookingDTO | PublicBookingLookupDTO;
    }
  | {
      kind: 'admin-report';
      overview: AdminOverviewDTO | null;
      bookings: BookingDTO[];
    };

const PRINT_EVENT = 'msc-trigger-print';

export function triggerBookingReceiptPrint(booking: BookingDTO | PublicBookingLookupDTO) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<PrintJob>(PRINT_EVENT, {
      detail: { kind: 'receipt', booking },
    }),
  );
}

export function triggerAdminReportPrint(
  overview: AdminOverviewDTO | null,
  bookings: BookingDTO[],
) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<PrintJob>(PRINT_EVENT, {
      detail: { kind: 'admin-report', overview, bookings },
    }),
  );
}

function ReceiptSheet({
  booking,
  settings,
}: {
  booking: BookingDTO | PublicBookingLookupDTO;
  settings: HotelSettingsDTO | null;
}) {
  const { t, locale, dir } = useApp();
  const nights = calculateNights(booking.checkIn, booking.checkOut);
  const full = 'guestName' in booking ? booking : null;
  const discountUsd = full?.discountUsd ?? 0;
  const grossUsd = Math.round((booking.totalPriceUsd + discountUsd) * 100) / 100;
  const issuedDate = new Date().toISOString().slice(0, 10);

  return (
    <div dir={dir} className="max-w-3xl mx-auto text-stone-900 bg-white space-y-6">
      <header className="border-b-2 border-stone-900 pb-4 flex items-start justify-between gap-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold text-stone-900">
            {settings?.brandName ?? 'Midtown Suites Cairo'}
          </h1>
          <p className="text-xs text-stone-600">
            {settings ? pickLocalized(settings.address, locale) : '14 Qasr El Nil St, Downtown Cairo'}
          </p>
          <p className="text-xs text-stone-600 tabular-nums">
            {settings?.contactPhone ?? '+20 2 2395 0100'} ·{' '}
            {settings?.contactEmail ?? 'concierge@midtownsuites.example'}
          </p>
        </div>

        <div className="text-end space-y-1 tabular-nums">
          <p className="text-xs uppercase tracking-widest font-semibold text-amber-800">
            {t.documents.folioTitle}
          </p>
          <p className="font-mono-tabular text-sm font-bold">{booking.bookingRef}</p>
          {full?.transactionRef && (
            <p className="font-mono-tabular text-xs text-stone-600">
              {full.transactionRef}
            </p>
          )}
          <p className="text-xs text-stone-500">
            {t.documents.issuedAt}: {issuedDate}
          </p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-4 border border-stone-300 rounded-lg p-4 text-xs tabular-nums">
        <div className="space-y-1.5">
          <p className="text-stone-500 font-semibold">{t.booking.guestName}</p>
          <p className="text-sm font-semibold">{full?.guestName ?? 'Verified Guest'}</p>
          {full?.guestEmail && <p className="text-stone-700">{full.guestEmail}</p>}
          {full?.guestPhone && <p className="text-stone-700">{full.guestPhone}</p>}
        </div>

        <div className="space-y-1.5">
          <p className="text-stone-500 font-semibold">{t.sections.roomsTitle}</p>
          <p className="text-sm font-semibold">
            {pickLocalized(booking.roomTypeName, locale)} · #{booking.roomNumber ?? 'TBA'}
          </p>
          <p className="text-stone-700">
            {booking.checkIn} ({settings?.checkInTime ?? '15:00'}) → {booking.checkOut} (
            {settings?.checkOutTime ?? '11:00'})
          </p>
          <p className="text-stone-700">
            {nights} {t.booking.nights} · {booking.guestsCount} {t.common.guestsUnit} ·{' '}
            <strong>{booking.status}</strong>
          </p>
        </div>
      </section>

      <table className="w-full border-collapse text-sm tabular-nums">
        <thead>
          <tr className="bg-stone-900 text-white text-xs">
            <th className="text-start py-2.5 px-3 font-semibold">{t.sections.roomsTitle}</th>
            <th className="text-start py-2.5 px-3 font-semibold">{t.hero.checkIn}</th>
            <th className="text-end py-2.5 px-3 font-semibold">USD</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-stone-200">
            <td className="py-3 px-3">
              {pickLocalized(booking.roomTypeName, locale)} ({nights} {t.booking.nights})
            </td>
            <td className="py-3 px-3 text-xs text-stone-600">
              {booking.checkIn} → {booking.checkOut}
            </td>
            <td className="py-3 px-3 text-end font-medium">${grossUsd.toFixed(2)}</td>
          </tr>
          {discountUsd > 0 && (
            <tr className="border-b border-stone-200 text-emerald-800">
              <td className="py-3 px-3">
                {t.booking.discount}
                {full?.couponCode ? ` (${full.couponCode})` : ''}
              </td>
              <td className="py-3 px-3 text-xs">{full?.couponCode ?? ''}</td>
              <td className="py-3 px-3 text-end font-medium">-${discountUsd.toFixed(2)}</td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr className="bg-amber-50 border-t-2 border-stone-900 font-bold text-base">
            <td className="py-3 px-3" colSpan={2}>
              {t.booking.total} ({full?.paymentStatus ?? 'PAID'})
            </td>
            <td className="py-3 px-3 text-end text-amber-900">
              ${booking.totalPriceUsd.toFixed(2)}
            </td>
          </tr>
        </tfoot>
      </table>

      {booking.specialRequests && (
        <div className="border border-stone-300 rounded-lg p-3.5 text-xs space-y-1">
          <p className="font-semibold text-stone-700">{t.booking.specialRequests}</p>
          <p className="text-stone-600">{booking.specialRequests}</p>
        </div>
      )}

      <footer className="border-t border-stone-300 pt-4 text-[11px] text-stone-500 flex flex-wrap justify-between gap-4">
        <p>{t.hero.checkInOutNote}</p>
        <p>{settings?.brandName ?? 'Midtown Suites Cairo'} · Official Folio Receipt</p>
      </footer>
    </div>
  );
}

function AdminReportSheet({
  overview,
  bookings,
  settings,
}: {
  overview: AdminOverviewDTO | null;
  bookings: BookingDTO[];
  settings: HotelSettingsDTO | null;
}) {
  const { t, locale, dir } = useApp();
  const issuedDate = new Date().toISOString().slice(0, 16).replace('T', ' ');

  return (
    <div dir={dir} className="max-w-5xl mx-auto text-stone-900 bg-white space-y-6">
      <header className="border-b-2 border-stone-900 pb-4 flex items-start justify-between gap-6">
        <div>
          <h1 className="font-display text-2xl font-bold">
            {settings?.brandName ?? 'Midtown Suites Cairo'} — {t.admin.overview}
          </h1>
          <p className="text-xs text-stone-600 mt-1">
            {t.documents.issuedAt}: {issuedDate} · {bookings.length} {t.admin.bookings}
          </p>
        </div>
      </header>

      {overview && (
        <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
          <div className="border border-stone-300 rounded p-3">
            <span className="text-stone-500 block">{t.admin.occupancy}</span>
            <strong className="text-lg">
              {overview.occupancyRate}% ({overview.occupiedToday}/{overview.totalRooms})
            </strong>
          </div>
          <div className="border border-stone-300 rounded p-3">
            <span className="text-stone-500 block">{t.admin.totalRevenue}</span>
            <strong className="text-lg">${overview.totalRevenueUsd.toFixed(2)}</strong>
          </div>
          <div className="border border-stone-300 rounded p-3">
            <span className="text-stone-500 block">
              {t.admin.adr} / {t.admin.revPar}
            </span>
            <strong className="text-lg">
              ${overview.adrUsd} / ${overview.revParUsd}
            </strong>
          </div>
        </div>
      )}

      <table className="w-full border-collapse text-xs tabular-nums">
        <thead>
          <tr className="bg-stone-900 text-white">
            <th className="text-start py-2 px-2">{t.booking.bookingRef}</th>
            <th className="text-start py-2 px-2">{t.booking.guestName}</th>
            <th className="text-start py-2 px-2">{t.sections.roomsTitle}</th>
            <th className="text-start py-2 px-2">{t.hero.checkIn}</th>
            <th className="text-start py-2 px-2">{t.hero.checkOut}</th>
            <th className="text-end py-2 px-2">{t.booking.total}</th>
            <th className="text-start py-2 px-2">Status</th>
          </tr>
        </thead>
        <tbody>
          {bookings.slice(0, 120).map((b) => (
            <tr key={b.id} className="border-b border-stone-200">
              <td className="py-1.5 px-2 font-mono-tabular">{b.bookingRef}</td>
              <td className="py-1.5 px-2">{b.guestName}</td>
              <td className="py-1.5 px-2">
                {pickLocalized(b.roomTypeName, locale)} (#{b.roomNumber ?? 'TBA'})
              </td>
              <td className="py-1.5 px-2">{b.checkIn}</td>
              <td className="py-1.5 px-2">{b.checkOut}</td>
              <td className="py-1.5 px-2 text-end font-semibold">${b.totalPriceUsd}</td>
              <td className="py-1.5 px-2">{b.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PrintReceiptHost() {
  const { settings } = useApp();
  const [job, setJob] = useState<PrintJob | null>(null);

  useEffect(() => {
    const onPrintEvent = (e: Event) => {
      const detail = (e as CustomEvent<PrintJob>).detail;
      if (!detail) return;
      document.body.setAttribute('data-printing-receipt', 'true');
      setJob(detail);
    };

    const cleanup = () => {
      document.body.removeAttribute('data-printing-receipt');
      setJob(null);
    };

    window.addEventListener(PRINT_EVENT, onPrintEvent);
    window.addEventListener('afterprint', cleanup);
    return () => {
      window.removeEventListener(PRINT_EVENT, onPrintEvent);
      window.removeEventListener('afterprint', cleanup);
      document.body.removeAttribute('data-printing-receipt');
    };
  }, []);

  useEffect(() => {
    if (!job) return;
    const timer = window.setTimeout(() => {
      window.print();
    }, 80);
    // Fallback cleanup in environments where afterprint does not fire reliably
    const fallbackTimer = window.setTimeout(() => {
      document.body.removeAttribute('data-printing-receipt');
      setJob(null);
    }, 8000);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(fallbackTimer);
    };
  }, [job]);

  if (!job) return null;

  return (
    <div id="print-receipt-sheet" aria-hidden="true">
      {job.kind === 'receipt' ? (
        <ReceiptSheet booking={job.booking} settings={settings} />
      ) : (
        <AdminReportSheet
          overview={job.overview}
          bookings={job.bookings}
          settings={settings}
        />
      )}
    </div>
  );
}
