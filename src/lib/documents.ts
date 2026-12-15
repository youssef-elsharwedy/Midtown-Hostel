import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { pickLocalized } from '../i18n/translations.ts';
import type {
  AdminOverviewDTO,
  AuditLogDTO,
  BookingDTO,
  ContactInquiryDTO,
  CouponDTO,
  HotelSettingsDTO,
  LocaleCode,
  LocalizedText,
  PublicBookingLookupDTO,
  ReviewDTO,
  RoomTypeDTO,
  RoomUnitDTO,
  SeasonalRateDTO,
} from '../types/hotel.ts';

export function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00Z`).getTime();
  const end = new Date(`${checkOut}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 1;
  return Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
}

/**
 * Standard PDF Type1 fonts only support Latin-1 glyphs cleanly.
 * For non-Latin scripts (Arabic, Greek) we fall back to English or ASCII-safe text in binary PDFs,
 * while HTML Print Receipt renders full native RTL Arabic and Unicode fonts.
 */
function pdfSafe(value: string | undefined | null, fallback = ''): string {
  const raw = (value ?? '').trim();
  if (!raw) return fallback;
  // Check if all characters are within Latin-1 / basic printable range
  const hasUnsupported = /[^\u0020-\u00FF\u2013\u2014\u2022]/.test(raw);
  if (!hasUnsupported) return raw;
  return fallback || raw.replace(/[^\u0020-\u00FF]/g, '').trim() || '—';
}

function pdfLocalized(text: LocalizedText | undefined, fallback = 'Suite'): string {
  if (!text) return fallback;
  return pdfSafe(text.en || text.fr || text.de || text.es || text.it || fallback, fallback);
}

function drawPdfHeader(
  doc: jsPDF,
  title: string,
  subtitle: string,
  settings: HotelSettingsDTO | null,
) {
  const brand = pdfSafe(settings?.brandName, 'Midtown Suites Cairo');
  const address = pdfLocalized(settings?.address, '14 Qasr El Nil St, Downtown Cairo, Egypt');
  const contact = `${pdfSafe(settings?.contactPhone, '+20 2 2395 0100')}  |  ${pdfSafe(settings?.contactEmail, 'concierge@midtownsuites.example')}`;

  doc.setFillColor(24, 24, 27);
  doc.rect(0, 0, 210, 34, 'F');

  doc.setFillColor(180, 83, 9);
  doc.rect(0, 34, 210, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(brand, 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(214, 211, 209);
  doc.text(address, 14, 21);
  doc.text(contact, 14, 26.5);

  doc.setTextColor(251, 191, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(title, 196, 15, { align: 'right' });

  doc.setTextColor(231, 229, 228);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(subtitle, 196, 22, { align: 'right' });
  doc.text(`Issued: ${new Date().toISOString().slice(0, 10)}`, 196, 27.5, { align: 'right' });
}

export function downloadBookingFolioPdf(
  booking: BookingDTO | PublicBookingLookupDTO,
  settings: HotelSettingsDTO | null,
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const nights = calculateNights(booking.checkIn, booking.checkOut);
  const fullBooking = 'guestName' in booking ? booking : null;
  const roomName = pdfLocalized(booking.roomTypeName, 'Boutique Suite');
  const discountUsd = fullBooking?.discountUsd ?? 0;
  const grossUsd = Math.round((booking.totalPriceUsd + discountUsd) * 100) / 100;

  drawPdfHeader(
    doc,
    'GUEST FOLIO & RECEIPT',
    `Ref: ${booking.bookingRef}`,
    settings,
  );

  doc.setTextColor(28, 25, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Reservation & Guest Details', 14, 46);

  autoTable(doc, {
    startY: 49,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, textColor: [41, 37, 36], lineColor: [231, 229, 228] },
    headStyles: { fillColor: [245, 245, 244], textColor: [28, 25, 23], fontStyle: 'bold' },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 42, fillColor: [250, 250, 249] },
      1: { cellWidth: 50 },
      2: { fontStyle: 'bold', cellWidth: 40, fillColor: [250, 250, 249] },
      3: { cellWidth: 50 },
    },
    body: [
      [
        'Guest Name',
        pdfSafe(fullBooking?.guestName, 'Verified Guest'),
        'Booking Ref',
        booking.bookingRef,
      ],
      [
        'Email',
        pdfSafe(fullBooking?.guestEmail, '—'),
        'Transaction Ref',
        pdfSafe(fullBooking?.transactionRef, 'DIRECT'),
      ],
      [
        'Phone',
        pdfSafe(fullBooking?.guestPhone, '—'),
        'Status',
        `${booking.status}${fullBooking?.paymentStatus ? ` (${fullBooking.paymentStatus})` : ''}`,
      ],
      [
        'Room Category',
        roomName,
        'Assigned Unit',
        booking.roomNumber ? `Room #${booking.roomNumber}` : 'To Be Assigned',
      ],
      [
        'Check-in',
        `${booking.checkIn} (${settings?.checkInTime ?? '15:00'})`,
        'Check-out',
        `${booking.checkOut} (${settings?.checkOutTime ?? '11:00'})`,
      ],
      ['Duration', `${nights} night(s)`, 'Occupancy', `${booking.guestsCount} guest(s)`],
    ],
  });

  const afterGuestY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 112;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('Itemized Statement of Charges', 14, afterGuestY + 10);

  const chargeRows: Array<[string, string, string]> = [
    [
      `${roomName} (${nights} night${nights > 1 ? 's' : ''})`,
      `${booking.checkIn} to ${booking.checkOut}`,
      `$${grossUsd.toFixed(2)}`,
    ],
  ];

  if (discountUsd > 0) {
    chargeRows.push([
      `Promotional Discount${fullBooking?.couponCode ? ` (${fullBooking.couponCode})` : ''}`,
      'Applied at checkout',
      `-$${discountUsd.toFixed(2)}`,
    ]);
  }

  autoTable(doc, {
    startY: afterGuestY + 13,
    theme: 'striped',
    styles: { fontSize: 9.5, cellPadding: 3.5, textColor: [41, 37, 36] },
    headStyles: { fillColor: [24, 24, 27], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 96 },
      1: { cellWidth: 52 },
      2: { halign: 'right', cellWidth: 34, fontStyle: 'bold' },
    },
    head: [['Description', 'Details', 'Amount (USD)']],
    body: chargeRows,
    foot: [['TOTAL DUE / SETTLED', 'USD', `$${booking.totalPriceUsd.toFixed(2)}`]],
    footStyles: { fillColor: [254, 243, 199], textColor: [120, 53, 15], fontStyle: 'bold' },
  });

  const afterChargesY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 165;

  if (booking.specialRequests) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(28, 25, 23);
    doc.text('Special Requests & Transfer Notes:', 14, afterChargesY + 10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(87, 83, 78);
    const wrapped = doc.splitTextToSize(pdfSafe(booking.specialRequests, 'Recorded on file'), 182);
    doc.text(wrapped, 14, afterChargesY + 15.5);
  }

  doc.setDrawColor(214, 211, 209);
  doc.line(14, 266, 196, 266);
  doc.setFontSize(8);
  doc.setTextColor(120, 113, 108);
  doc.text(
    'Check-in from 15:00 · Check-out until 11:00 · Free modification or cancellation up to 48 hours prior to arrival.',
    14,
    272,
  );
  doc.text(
    '24-Hour Front Desk · Valid passport or Egyptian National ID required upon arrival.',
    14,
    277,
  );

  doc.save(`Midtown-Folio-${booking.bookingRef}.pdf`);
}

export function downloadGuestInvoicesPdf(
  bookings: BookingDTO[],
  guestLabel: string,
  settings: HotelSettingsDTO | null,
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const totalUsd = bookings
    .filter((b) => b.status !== 'CANCELLED')
    .reduce((sum, b) => sum + b.totalPriceUsd, 0);
  const totalDiscounts = bookings.reduce((sum, b) => sum + b.discountUsd, 0);

  drawPdfHeader(
    doc,
    'GUEST ACCOUNT STATEMENT',
    pdfSafe(guestLabel, 'Guest Account'),
    settings,
  );

  autoTable(doc, {
    startY: 44,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [24, 24, 27], textColor: [255, 255, 255] },
    head: [['Booking Ref', 'Room Category', 'Check-in', 'Check-out', 'Discount', 'Total (USD)', 'Status']],
    body: bookings.map((b) => [
      b.bookingRef,
      pdfLocalized(b.roomTypeName, 'Suite'),
      b.checkIn,
      b.checkOut,
      b.discountUsd > 0 ? `-$${b.discountUsd}` : '$0',
      `$${b.totalPriceUsd.toFixed(2)}`,
      `${b.status}`,
    ]),
    foot: [
      [
        `Total (${bookings.length} stays)`,
        '',
        '',
        '',
        `-$${totalDiscounts.toFixed(2)}`,
        `$${totalUsd.toFixed(2)}`,
        'Active Total',
      ],
    ],
    footStyles: { fillColor: [254, 243, 199], textColor: [120, 53, 15], fontStyle: 'bold' },
  });

  doc.save(`Midtown-Invoices-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function downloadAdminReportPdf(
  overview: AdminOverviewDTO | null,
  bookings: BookingDTO[],
  settings: HotelSettingsDTO | null,
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const brand = pdfSafe(settings?.brandName, 'Midtown Suites Cairo');

  doc.setFillColor(24, 24, 27);
  doc.rect(0, 0, 297, 26, 'F');
  doc.setFillColor(180, 83, 9);
  doc.rect(0, 26, 297, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(`${brand} — Executive Operations Report`, 14, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(214, 211, 209);
  doc.text(
    `Generated: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC  |  Records: ${bookings.length}`,
    14,
    20,
  );

  let cursorY = 34;

  if (overview) {
    autoTable(doc, {
      startY: cursorY,
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      headStyles: { fillColor: [68, 64, 60], textColor: [255, 255, 255] },
      head: [['Occupancy', 'Occupied Units', 'Total Revenue', 'ADR', 'RevPAR', 'Confirmed Stays', 'Open Inquiries']],
      body: [
        [
          `${overview.occupancyRate}%`,
          `${overview.occupiedToday} / ${overview.totalRooms}`,
          `$${overview.totalRevenueUsd.toFixed(2)}`,
          `$${overview.adrUsd.toFixed(2)}`,
          `$${overview.revParUsd.toFixed(2)}`,
          String(overview.confirmedBookings),
          String(overview.openInquiries),
        ],
      ],
    });
    cursorY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 55) + 6;
  }

  autoTable(doc, {
    startY: cursorY,
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [24, 24, 27], textColor: [255, 255, 255] },
    head: [['Ref', 'Guest', 'Email', 'Room Category', 'Unit', 'Check-in', 'Check-out', 'Nights', 'Discount', 'Total USD', 'Status']],
    body: bookings.slice(0, 150).map((b) => [
      b.bookingRef,
      pdfSafe(b.guestName, 'Guest'),
      pdfSafe(b.guestEmail, '—'),
      pdfLocalized(b.roomTypeName, 'Suite'),
      b.roomNumber ? `#${b.roomNumber}` : 'TBA',
      b.checkIn,
      b.checkOut,
      String(calculateNights(b.checkIn, b.checkOut)),
      b.discountUsd > 0 ? `-$${b.discountUsd}` : '$0',
      `$${b.totalPriceUsd.toFixed(2)}`,
      b.status,
    ]),
  });

  doc.save(`Midtown-Operations-Report-${new Date().toISOString().slice(0, 10)}.pdf`);
}

function autoFitColumns(rows: Array<Record<string, unknown>>) {
  if (rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((key) => {
    const maxLen = Math.max(
      key.length,
      ...rows.map((r) => String(r[key] ?? '').length),
    );
    return { wch: Math.min(Math.max(maxLen + 3, 10), 42) };
  });
}

function appendSheet(
  wb: XLSX.WorkBook,
  name: string,
  rows: Array<Record<string, unknown>>,
) {
  const safeRows = rows.length > 0 ? rows : [{ Info: 'No records available' }];
  const ws = XLSX.utils.json_to_sheet(safeRows);
  ws['!cols'] = autoFitColumns(safeRows);
  XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
}

export function exportBookingsExcel(
  bookings: BookingDTO[],
  locale: LocaleCode,
  filenamePrefix = 'midtown-bookings',
) {
  const wb = XLSX.utils.book_new();
  const rows = bookings.map((b) => ({
    'Booking Ref': b.bookingRef,
    'Transaction Ref': b.transactionRef ?? '',
    'Guest Name': b.guestName,
    Email: b.guestEmail,
    Phone: b.guestPhone,
    'Room Category': pickLocalized(b.roomTypeName, locale),
    'Unit #': b.roomNumber ?? 'TBA',
    'Check-in': b.checkIn,
    'Check-out': b.checkOut,
    Nights: calculateNights(b.checkIn, b.checkOut),
    Guests: b.guestsCount,
    'Coupon Code': b.couponCode ?? '',
    'Discount (USD)': b.discountUsd,
    'Total (USD)': b.totalPriceUsd,
    'Payment Status': b.paymentStatus ?? 'PAID',
    'Booking Status': b.status,
    'Special Requests': b.specialRequests,
    'Created At': b.createdAt.slice(0, 10),
  }));

  appendSheet(wb, 'Bookings', rows);
  XLSX.writeFile(wb, `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportGuestInvoicesExcel(bookings: BookingDTO[], locale: LocaleCode) {
  const wb = XLSX.utils.book_new();
  const rows: Array<Record<string, unknown>> = bookings.map((b) => ({
    'Booking Ref': b.bookingRef,
    'Transaction Ref': b.transactionRef ?? '',
    'Room Category': pickLocalized(b.roomTypeName, locale),
    'Unit #': b.roomNumber ?? 'TBA',
    'Check-in': b.checkIn,
    'Check-out': b.checkOut,
    Nights: calculateNights(b.checkIn, b.checkOut),
    'Discount (USD)': b.discountUsd,
    'Total (USD)': b.totalPriceUsd,
    'Payment Status': b.paymentStatus ?? 'PAID',
    'Booking Status': b.status,
  }));

  const activeTotal = bookings
    .filter((b) => b.status !== 'CANCELLED')
    .reduce((sum, b) => sum + b.totalPriceUsd, 0);
  const totalDiscount = bookings.reduce((sum, b) => sum + b.discountUsd, 0);

  rows.push({
    'Booking Ref': 'TOTAL (Active Stays)',
    'Transaction Ref': '',
    'Room Category': '',
    'Unit #': '',
    'Check-in': '',
    'Check-out': '',
    Nights: bookings.reduce((s, b) => s + calculateNights(b.checkIn, b.checkOut), 0),
    'Discount (USD)': Math.round(totalDiscount * 100) / 100,
    'Total (USD)': Math.round(activeTotal * 100) / 100,
    'Payment Status': '',
    'Booking Status': '',
  });

  appendSheet(wb, 'Invoices & Folios', rows);
  XLSX.writeFile(wb, `midtown-my-invoices-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportAdminOperationsWorkbook(payload: {
  overview: AdminOverviewDTO | null;
  bookings: BookingDTO[];
  rooms: RoomUnitDTO[];
  roomTypes: RoomTypeDTO[];
  seasonalRates: SeasonalRateDTO[];
  coupons: CouponDTO[];
  inquiries: ContactInquiryDTO[];
  reviews: ReviewDTO[];
  auditLogs: AuditLogDTO[];
  locale: LocaleCode;
}) {
  const wb = XLSX.utils.book_new();
  const {
    overview,
    bookings,
    rooms,
    roomTypes,
    seasonalRates,
    coupons,
    inquiries,
    reviews,
    auditLogs,
    locale,
  } = payload;

  if (overview) {
    appendSheet(wb, 'KPI Summary', [
      { Metric: 'Occupancy Rate (%)', Value: overview.occupancyRate },
      { Metric: 'Occupied Today', Value: overview.occupiedToday },
      { Metric: 'Total Physical Units', Value: overview.totalRooms },
      { Metric: 'Total Revenue (USD)', Value: overview.totalRevenueUsd },
      { Metric: 'ADR (USD)', Value: overview.adrUsd },
      { Metric: 'RevPAR (USD)', Value: overview.revParUsd },
      { Metric: 'Confirmed Stays', Value: overview.confirmedBookings },
      { Metric: 'Pending Bookings', Value: overview.pendingBookings },
      { Metric: 'Pending Reviews', Value: overview.pendingReviews },
      { Metric: 'Open Inquiries', Value: overview.openInquiries },
    ]);

    appendSheet(
      wb,
      'Monthly Revenue',
      overview.revenueByMonth.map((m) => ({
        Month: m.month,
        'Revenue (USD)': m.revenue,
        Bookings: m.bookings,
      })),
    );
  }

  appendSheet(
    wb,
    'Bookings',
    bookings.map((b) => ({
      'Booking Ref': b.bookingRef,
      'Transaction Ref': b.transactionRef ?? '',
      'Guest Name': b.guestName,
      Email: b.guestEmail,
      Phone: b.guestPhone,
      'Room Category': pickLocalized(b.roomTypeName, locale),
      'Unit #': b.roomNumber ?? 'TBA',
      'Check-in': b.checkIn,
      'Check-out': b.checkOut,
      Nights: calculateNights(b.checkIn, b.checkOut),
      Guests: b.guestsCount,
      'Discount (USD)': b.discountUsd,
      'Total (USD)': b.totalPriceUsd,
      'Payment Status': b.paymentStatus ?? 'PAID',
      Status: b.status,
      'Special Requests': b.specialRequests,
    })),
  );

  appendSheet(
    wb,
    'Room Types & Units',
    rooms.map((rm) => {
      const rt = roomTypes.find((t) => t.id === rm.roomTypeId);
      return {
        'Unit #': rm.roomNumber,
        Floor: rm.floor,
        Category: rt ? pickLocalized(rt.name, locale) : `#${rm.roomTypeId}`,
        'Base Rate (USD)': rt?.basePriceUsd ?? 0,
        Status: rm.status,
        Notes: rm.notes,
      };
    }),
  );

  appendSheet(
    wb,
    'Rates & Coupons',
    [
      ...seasonalRates.map((sr) => ({
        Kind: 'Seasonal Override',
        CodeOrTitle: sr.title,
        RoomTypeId: sr.roomTypeId,
        Value: sr.priceOverrideUsd,
        ValidFrom: sr.startDate,
        ValidTo: sr.endDate,
        Active: 'YES',
      })),
      ...coupons.map((cp) => ({
        Kind: `Coupon (${cp.discountType})`,
        CodeOrTitle: cp.code,
        RoomTypeId: 'ALL',
        Value: cp.value,
        ValidFrom: cp.validFrom,
        ValidTo: cp.validTo,
        Active: cp.isActive ? 'YES' : 'NO',
      })),
    ],
  );

  appendSheet(
    wb,
    'Concierge Inquiries',
    inquiries.map((inq) => ({
      ID: inq.id,
      Guest: inq.fullName,
      Email: inq.email,
      Phone: inq.phone,
      Subject: inq.subject,
      Message: inq.message,
      Status: inq.status,
      CreatedAt: inq.createdAt.slice(0, 19).replace('T', ' '),
    })),
  );

  appendSheet(
    wb,
    'Guest Reviews',
    reviews.map((rev) => ({
      ID: rev.id,
      Author: rev.authorName,
      Country: rev.country,
      Rating: rev.rating,
      Cleanliness: rev.cleanlinessScore,
      Location: rev.locationScore,
      Staff: rev.staffScore,
      Breakfast: rev.breakfastScore,
      Comment: rev.comment,
      Status: rev.status,
    })),
  );

  if (auditLogs.length > 0) {
    appendSheet(
      wb,
      'Audit Log',
      auditLogs.map((log) => ({
        Timestamp: log.createdAt.slice(0, 19).replace('T', ' '),
        Actor: log.actorEmail,
        Action: log.action,
        Entity: `${log.entity} #${log.entityId}`,
        Details: log.details,
      })),
    );
  }

  XLSX.writeFile(wb, `midtown-operations-workbook-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportBookingsCsv(bookings: BookingDTO[], locale: LocaleCode) {
  const header = [
    'BookingRef',
    'TransactionRef',
    'GuestName',
    'Email',
    'Phone',
    'RoomCategory',
    'RoomUnit',
    'CheckIn',
    'CheckOut',
    'Nights',
    'Guests',
    'CouponCode',
    'DiscountUSD',
    'TotalUSD',
    'PaymentStatus',
    'Status',
    'SpecialRequests',
  ];
  const lines = bookings.map((b) =>
    [
      b.bookingRef,
      b.transactionRef ?? '',
      b.guestName,
      b.guestEmail,
      b.guestPhone,
      pickLocalized(b.roomTypeName, locale),
      b.roomNumber ?? 'TBA',
      b.checkIn,
      b.checkOut,
      calculateNights(b.checkIn, b.checkOut),
      b.guestsCount,
      b.couponCode ?? '',
      b.discountUsd,
      b.totalPriceUsd,
      b.paymentStatus ?? 'PAID',
      b.status,
      b.specialRequests,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  // Prepend UTF-8 BOM so Microsoft Excel renders Arabic & European characters properly
  const csv = `\uFEFF${[header.join(','), ...lines].join('\r\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `midtown-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportFinancialSummaryCsv(
  overview: AdminOverviewDTO | null,
  bookings: BookingDTO[],
  locale: LocaleCode,
) {
  const activeBookings = bookings.filter((b) => b.status !== 'CANCELLED');
  const cancelledBookings = bookings.filter((b) => b.status === 'CANCELLED');
  const grossBeforeDiscount = activeBookings.reduce(
    (sum, b) => sum + b.totalPriceUsd + b.discountUsd,
    0,
  );
  const totalDiscounts = activeBookings.reduce((sum, b) => sum + b.discountUsd, 0);
  const netRevenue = activeBookings.reduce((sum, b) => sum + b.totalPriceUsd, 0);
  const totalNights = activeBookings.reduce(
    (sum, b) => sum + calculateNights(b.checkIn, b.checkOut),
    0,
  );
  const avgBookingValue = activeBookings.length > 0 ? netRevenue / activeBookings.length : 0;

  const rows: string[][] = [
    ['Section', 'Metric / Category', 'Count / Nights', 'Gross USD', 'Discounts USD', 'Net Revenue USD', 'Share / Rate'],
    ['Property KPIs', 'Occupancy Rate', String(overview?.occupiedToday ?? 0), '', '', '', `${overview?.occupancyRate ?? 0}%`],
    ['Property KPIs', 'Total Physical Units', String(overview?.totalRooms ?? 0), '', '', '', ''],
    ['Property KPIs', 'Average Daily Rate (ADR)', '', '', '', (overview?.adrUsd ?? 0).toFixed(2), 'USD'],
    ['Property KPIs', 'Revenue Per Available Room (RevPAR)', '', '', '', (overview?.revParUsd ?? 0).toFixed(2), 'USD'],
    ['Property KPIs', 'Active Reservations (Filtered)', String(activeBookings.length), grossBeforeDiscount.toFixed(2), totalDiscounts.toFixed(2), netRevenue.toFixed(2), `${totalNights} nights`],
    ['Property KPIs', 'Average Booking Value', String(activeBookings.length), '', '', avgBookingValue.toFixed(2), 'USD'],
    ['Property KPIs', 'Cancelled Reservations (Excluded)', String(cancelledBookings.length), '', '', cancelledBookings.reduce((s, b) => s + b.totalPriceUsd, 0).toFixed(2), 'CANCELLED'],
  ];

  if (overview?.revenueByMonth?.length) {
    const overviewTotal = overview.revenueByMonth.reduce((s, m) => s + m.revenue, 0);
    for (const m of overview.revenueByMonth) {
      const share = overviewTotal > 0 ? ((m.revenue / overviewTotal) * 100).toFixed(1) : '0.0';
      rows.push([
        'Monthly Revenue',
        m.month,
        String(m.bookings),
        '',
        '',
        m.revenue.toFixed(2),
        `${share}%`,
      ]);
    }
  }

  const byCategory = new Map<string, { count: number; nights: number; gross: number; discount: number; net: number }>();
  for (const b of activeBookings) {
    const label = pickLocalized(b.roomTypeName, locale) || `RoomType #${b.roomTypeId}`;
    const prev = byCategory.get(label) ?? { count: 0, nights: 0, gross: 0, discount: 0, net: 0 };
    prev.count += 1;
    prev.nights += calculateNights(b.checkIn, b.checkOut);
    prev.gross += b.totalPriceUsd + b.discountUsd;
    prev.discount += b.discountUsd;
    prev.net += b.totalPriceUsd;
    byCategory.set(label, prev);
  }

  for (const [category, stats] of byCategory.entries()) {
    const share = netRevenue > 0 ? ((stats.net / netRevenue) * 100).toFixed(1) : '0.0';
    rows.push([
      'Room Category',
      category,
      `${stats.count} stays / ${stats.nights} nights`,
      stats.gross.toFixed(2),
      stats.discount.toFixed(2),
      stats.net.toFixed(2),
      `${share}%`,
    ]);
  }

  const csv = `\uFEFF${rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `midtown-financial-summary-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

