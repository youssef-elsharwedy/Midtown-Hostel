import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  FileDown,
  FileSpreadsheet,
  FileText,
  Home,
  LogIn,
  MessageSquarePlus,
  Pencil,
  Printer,
  RotateCcw,
  ShieldAlert,
  UserCog,
  Wifi,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext.tsx';
import { LOCALE_OPTIONS, pickLocalized } from '../../i18n/translations.ts';
import {
  downloadBookingFolioPdf,
  downloadGuestInvoicesPdf,
  exportGuestInvoicesExcel,
} from '../../lib/documents.ts';
import { authFetch } from '../../lib/firebase.ts';
import type { BookingDTO, BookingStatus, LocaleCode, ReviewDTO } from '../../types/hotel.ts';
import { triggerBookingReceiptPrint } from '../shared/PrintReceiptHost.tsx';
import {
  Button,
  ConfirmDialog,
  DataTable,
  DatePicker,
  Dropdown,
  EmptyState,
  Field,
  Input,
  Modal,
  NumberStepper,
  PortalShell,
  SegmentedTabs,
  StatCard,
  StatusText,
  SurfaceCard,
  Textarea,
} from '../ui/index.ts';

type GuestTab = 'overview' | 'bookings' | 'invoices' | 'reviews' | 'profile';
type BookingFilter = 'ALL' | BookingStatus;

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function GuestPortal() {
  const {
    t,
    locale,
    setLocale,
    theme,
    toggleTheme,
    setPortal,
    settings,
    dbUser,
    authLoading,
    signIn,
    signOut,
    refreshUser,
    refreshCatalog,
    notify,
  } = useApp();

  const [tab, setTab] = useState<GuestTab>('overview');
  const [bookings, setBookings] = useState<BookingDTO[]>([]);
  const [reviews, setReviews] = useState<ReviewDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [bookingFilter, setBookingFilter] = useState<BookingFilter>('ALL');
  const [editingRequests, setEditingRequests] = useState<Record<number, string>>({});

  const [modifyTarget, setModifyTarget] = useState<BookingDTO | null>(null);
  const [modifyForm, setModifyForm] = useState({
    checkIn: '',
    checkOut: '',
    guestsCount: 1,
    guestPhone: '',
    specialRequests: '',
  });
  const [savingModify, setSavingModify] = useState(false);

  const [invoiceBooking, setInvoiceBooking] = useState<BookingDTO | null>(null);

  const [reviewForm, setReviewForm] = useState({
    bookingId: '',
    rating: 10,
    cleanlinessScore: 10,
    locationScore: 10,
    staffScore: 10,
    breakfastScore: 9,
    country: 'EG',
    comment: '',
  });

  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    preferredLocale: locale as LocaleCode,
  });

  const [cancelTargetId, setCancelTargetId] = useState<number | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    if (dbUser) {
      setProfileForm({
        fullName: dbUser.fullName,
        phone: dbUser.phone,
        preferredLocale: dbUser.preferredLocale,
      });
    }
  }, [dbUser]);

  const loadGuestData = useCallback(async () => {
    if (!dbUser) return;
    setLoading(true);
    try {
      const [bRes, rRes] = await Promise.all([
        authFetch('/api/guest/bookings'),
        authFetch('/api/guest/reviews'),
      ]);
      if (bRes.ok) setBookings((await bRes.json()).bookings ?? []);
      if (rRes.ok) setReviews((await rRes.json()).reviews ?? []);
    } catch {
      notify('Unable to load guest portal records', 'error');
    } finally {
      setLoading(false);
    }
  }, [dbUser, notify]);

  useEffect(() => {
    loadGuestData();
  }, [loadGuestData]);

  const upcomingStay = useMemo(() => {
    return (
      bookings
        .filter((b) => (b.status === 'CONFIRMED' || b.status === 'PENDING') && b.checkOut >= todayIso)
        .sort((a, b) => a.checkIn.localeCompare(b.checkIn))[0] ?? null
    );
  }, [bookings, todayIso]);

  const filteredBookings = useMemo(() => {
    if (bookingFilter === 'ALL') return bookings;
    return bookings.filter((b) => b.status === bookingFilter);
  }, [bookings, bookingFilter]);

  const totalNights = useMemo(() => {
    return bookings
      .filter((b) => b.status !== 'CANCELLED')
      .reduce((sum, b) => {
        const diff =
          (new Date(`${b.checkOut}T00:00:00Z`).getTime() -
            new Date(`${b.checkIn}T00:00:00Z`).getTime()) /
          (1000 * 60 * 60 * 24);
        return sum + Math.max(1, Math.round(diff));
      }, 0);
  }, [bookings]);

  const daysUntilStay = useMemo(() => {
    if (!upcomingStay) return null;
    const diff =
      (new Date(`${upcomingStay.checkIn}T00:00:00Z`).getTime() -
        new Date(`${todayIso}T00:00:00Z`).getTime()) /
      (1000 * 60 * 60 * 24);
    return Math.max(0, Math.round(diff));
  }, [upcomingStay, todayIso]);

  const handleCancelBooking = async (bookingId: number) => {
    try {
      const res = await authFetch(`/api/guest/bookings/${bookingId}/cancel`, { method: 'POST' });
      if (!res.ok) {
        const err = await res.json();
        notify(err.error || 'Could not cancel booking', 'error');
        return;
      }
      await loadGuestData();
      await refreshCatalog();
      notify(locale === 'ar' ? 'تم إلغاء الحجز' : 'Booking cancelled', 'info');
    } catch {
      notify('Failed to cancel booking', 'error');
    }
  };

  const handleSaveRequests = async (bookingId: number, explicitText?: string) => {
    const specialRequests = explicitText ?? editingRequests[bookingId] ?? '';
    try {
      const res = await authFetch(`/api/guest/bookings/${bookingId}/requests`, {
        method: 'PATCH',
        body: JSON.stringify({ specialRequests }),
      });
      if (!res.ok) {
        notify('Failed to update requests', 'error');
        return;
      }
      await loadGuestData();
      notify(locale === 'ar' ? 'تم تحديث الطلبات الخاصة' : 'Special requests updated', 'success');
    } catch {
      notify('Update failed', 'error');
    }
  };

  const openModifyModal = (b: BookingDTO) => {
    setModifyTarget(b);
    setModifyForm({
      checkIn: b.checkIn,
      checkOut: b.checkOut,
      guestsCount: b.guestsCount,
      guestPhone: b.guestPhone,
      specialRequests: b.specialRequests,
    });
  };

  const handleModifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modifyTarget) return;
    setSavingModify(true);
    try {
      const res = await authFetch(`/api/guest/bookings/${modifyTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify(modifyForm),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Could not modify booking', 'error');
        return;
      }
      setModifyTarget(null);
      await loadGuestData();
      await refreshCatalog();
      notify(locale === 'ar' ? 'تم تحديث الحجز بنجاح' : 'Reservation updated', 'success');
    } catch {
      notify('Failed to update booking', 'error');
    } finally {
      setSavingModify(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dbUser) return;
    try {
      const res = await authFetch('/api/guest/reviews', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: reviewForm.bookingId ? Number(reviewForm.bookingId) : undefined,
          authorName: dbUser.fullName || dbUser.email,
          country: reviewForm.country,
          rating: reviewForm.rating,
          cleanlinessScore: reviewForm.cleanlinessScore,
          locationScore: reviewForm.locationScore,
          staffScore: reviewForm.staffScore,
          breakfastScore: reviewForm.breakfastScore,
          comment: reviewForm.comment,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        notify(err.error || 'Failed to submit review', 'error');
        return;
      }
      setReviewForm((p) => ({ ...p, comment: '' }));
      await loadGuestData();
      notify(locale === 'ar' ? 'تم إرسال تقييمك للمراجعة' : 'Review submitted for approval', 'success');
    } catch {
      notify('Network error submitting review', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch('/api/guest/profile', {
        method: 'PATCH',
        body: JSON.stringify(profileForm),
      });
      if (!res.ok) {
        notify('Failed to update profile', 'error');
        return;
      }
      setLocale(profileForm.preferredLocale);
      await refreshUser();
      notify(locale === 'ar' ? 'تم حفظ الملف الشخصي' : 'Profile saved', 'success');
    } catch {
      notify('Profile update failed', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      const res = await authFetch('/api/guest/account', { method: 'DELETE' });
      if (!res.ok) {
        notify('Account deletion failed', 'error');
        return;
      }
      await signOut();
      setPortal('public');
    } catch {
      notify('Unable to delete account', 'error');
    }
  };

  const navItems = [
    { id: 'overview' as const, label: t.guest.overview, icon: Home },
    { id: 'bookings' as const, label: t.guest.myBookings, icon: CalendarCheck },
    { id: 'invoices' as const, label: t.guest.invoices, icon: FileText },
    { id: 'reviews' as const, label: t.guest.reviews, icon: MessageSquarePlus },
    { id: 'profile' as const, label: t.guest.profile, icon: UserCog },
  ];

  return (
    <PortalShell
      portalTitle={t.portals.guestPortal}
      navItems={navItems}
      activeTab={tab}
      onSelectTab={setTab}
      locale={locale}
      onChangeLocale={setLocale}
      theme={theme}
      onToggleTheme={toggleTheme}
      signedIn={Boolean(dbUser)}
      onSignOut={signOut}
      signOutLabel={t.portals.signOut}
      publicLabel={t.portals.publicWeb}
      onGoPublic={() => setPortal('public')}
      sidebarFooter={
        dbUser && dbUser.role !== 'GUEST' ? (
          <Button variant="outline" size="sm" className="w-full" onClick={() => setPortal('admin')}>
            {t.portals.adminDashboard}
          </Button>
        ) : undefined
      }
    >
      {authLoading ? (
        <div className="p-8 text-sm text-stone-500">{t.common.loading}</div>
      ) : !dbUser ? (
        <SurfaceCard className="max-w-md mx-auto mt-12 p-8 text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold">{t.portals.guestPortal}</h2>
          <p className="text-sm text-stone-600 dark:text-stone-400">{t.booking.signInToBook}</p>
          <Button className="w-full" onClick={signIn}>
            <LogIn className="w-4 h-4" />
            <span>{t.portals.signIn}</span>
          </Button>
        </SurfaceCard>
      ) : (
        <>
          {tab === 'overview' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold">
                  {dbUser.fullName || dbUser.email}
                </h1>
                <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1">
                  {settings?.brandName ?? 'Midtown Suites Cairo'} · {t.guest.overview}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard
                  label={t.guest.myBookings}
                  value={bookings.filter((b) => b.status !== 'CANCELLED').length}
                  accent
                />
                <StatCard label={t.booking.nights} value={totalNights} />
                <StatCard label={t.guest.reviews} value={reviews.length} />
              </div>

              {upcomingStay ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <SurfaceCard className="lg:col-span-8 p-6 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 dark:border-zinc-800 pb-4">
                      <div>
                        <span className="text-xs font-medium text-amber-800 dark:text-amber-400 tabular-nums">
                          {daysUntilStay === 0
                            ? locale === 'ar'
                              ? 'الوصول اليوم'
                              : 'Arriving Today'
                            : `${daysUntilStay} ${locale === 'ar' ? 'أيام متبقية' : 'days until arrival'}`}
                        </span>
                        <h2 className="font-display text-2xl font-semibold mt-0.5">
                          {pickLocalized(upcomingStay.roomTypeName, locale)}
                        </h2>
                        <p className="text-xs text-stone-500 font-mono-tabular mt-1">
                          {upcomingStay.bookingRef} · Unit #{upcomingStay.roomNumber ?? 'TBA'}
                        </p>
                      </div>
                      <StatusText status={upcomingStay.status} />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs tabular-nums">
                      <div>
                        <span className="text-stone-500 block">{t.hero.checkIn}</span>
                        <span className="font-semibold text-sm">
                          {upcomingStay.checkIn} ({settings?.checkInTime ?? '15:00'})
                        </span>
                      </div>
                      <div>
                        <span className="text-stone-500 block">{t.hero.checkOut}</span>
                        <span className="font-semibold text-sm">
                          {upcomingStay.checkOut} ({settings?.checkOutTime ?? '11:00'})
                        </span>
                      </div>
                      <div>
                        <span className="text-stone-500 block">{t.booking.total}</span>
                        <span className="font-semibold text-sm text-amber-800 dark:text-amber-400">
                          ${upcomingStay.totalPriceUsd}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => openModifyModal(upcomingStay)}>
                        <Pencil className="w-3.5 h-3.5" />
                        <span>{t.guest.modifyBooking}</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleSaveRequests(
                            upcomingStay.id,
                            upcomingStay.specialRequests
                              ? `${upcomingStay.specialRequests} · Airport Transfer Requested`
                              : 'Airport Transfer Requested',
                          )
                        }
                      >
                        + Airport Transfer
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => downloadBookingFolioPdf(upcomingStay, settings)}
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>{t.documents.downloadPdf}</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => triggerBookingReceiptPrint(upcomingStay)}
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{t.documents.printReceipt}</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleSaveRequests(
                            upcomingStay.id,
                            upcomingStay.specialRequests
                              ? `${upcomingStay.specialRequests} · Late Check-out 14:00 Requested`
                              : 'Late Check-out 14:00 Requested',
                          )
                        }
                      >
                        + Late Check-out
                      </Button>
                    </div>
                  </SurfaceCard>

                  <SurfaceCard className="lg:col-span-4 p-6 space-y-4">
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      <Wifi className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                      <span>{locale === 'ar' ? 'دليل الإقامة الرقمي' : 'Digital Stay Key & Wi-Fi'}</span>
                    </div>
                    <div className="space-y-2 text-xs text-stone-600 dark:text-stone-400 tabular-nums">
                      <p>
                        <strong>Wi-Fi Network:</strong> MidtownSuites_Guest
                      </p>
                      <p>
                        <strong>Access:</strong> Room #{upcomingStay.roomNumber ?? '201'} + Last Name
                      </p>
                      <p>
                        <strong>24h Desk:</strong> {settings?.contactPhone ?? '+20 2 2395 0100'}
                      </p>
                    </div>
                    <Button variant="outline" size="sm" className="w-full" onClick={() => setTab('invoices')}>
                      {t.guest.invoices}
                    </Button>
                  </SurfaceCard>
                </div>
              ) : (
                <EmptyState
                  message={t.guest.noBookings}
                  action={<Button onClick={() => setPortal('public')}>{t.nav.bookNow}</Button>}
                />
              )}
            </div>
          )}

          {tab === 'bookings' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-display text-2xl sm:text-3xl font-semibold">
                  {t.guest.myBookings}
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  <SegmentedTabs<BookingFilter>
                    value={bookingFilter}
                    onChange={setBookingFilter}
                    items={[
                      { value: 'ALL', label: t.sections.filterAll },
                      { value: 'CONFIRMED', label: 'CONFIRMED' },
                      { value: 'PENDING', label: 'PENDING' },
                      { value: 'COMPLETED', label: 'COMPLETED' },
                      { value: 'CANCELLED', label: 'CANCELLED' },
                    ]}
                  />
                  {bookingFilter !== 'ALL' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setBookingFilter('ALL')}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t.documents.reset}</span>
                    </Button>
                  )}
                </div>
              </div>

              {loading ? (
                <p className="text-sm text-stone-500">{t.common.loading}</p>
              ) : filteredBookings.length === 0 ? (
                <EmptyState
                  message={t.guest.noBookings}
                  action={<Button onClick={() => setPortal('public')}>{t.nav.bookNow}</Button>}
                />
              ) : (
                <div className="space-y-4">
                  {filteredBookings.map((b) => (
                    <SurfaceCard key={b.id} className="p-5 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <span className="font-mono-tabular text-xs text-stone-500 dark:text-stone-400">
                            {b.bookingRef} · #{b.roomNumber ?? 'TBA'}
                          </span>
                          <h3 className="text-lg font-semibold mt-0.5">
                            {pickLocalized(b.roomTypeName, locale)}
                          </h3>
                          <p className="text-xs text-stone-600 dark:text-stone-400 tabular-nums mt-1">
                            {b.checkIn} → {b.checkOut} · {b.guestsCount} {t.common.guestsUnit}
                          </p>
                        </div>
                        <div className="text-end tabular-nums space-y-0.5">
                          <span className="block text-lg font-semibold text-amber-800 dark:text-amber-400">
                            ${b.totalPriceUsd}
                          </span>
                          <StatusText status={b.status} />
                        </div>
                      </div>

                      {b.status !== 'CANCELLED' && b.status !== 'COMPLETED' && (
                        <div className="pt-3 border-t border-stone-100 dark:border-zinc-800 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
                          <div className="flex-1 flex gap-2">
                            <Input
                              type="text"
                              value={editingRequests[b.id] ?? b.specialRequests}
                              onChange={(e) =>
                                setEditingRequests((p) => ({ ...p, [b.id]: e.target.value }))
                              }
                              placeholder={t.booking.specialRequests}
                              className="h-8 text-xs"
                            />
                            <Button variant="outline" size="sm" onClick={() => handleSaveRequests(b.id)}>
                              {t.guest.saveRequests}
                            </Button>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <Button variant="outline" size="sm" onClick={() => openModifyModal(b)}>
                              <Pencil className="w-3.5 h-3.5" />
                              <span>{t.guest.modifyBooking}</span>
                            </Button>
                            <Button variant="danger" size="sm" onClick={() => setCancelTargetId(b.id)}>
                              {t.guest.cancelBooking}
                            </Button>
                          </div>
                        </div>
                      )}
                    </SurfaceCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'invoices' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-2xl sm:text-3xl font-semibold">
                  {t.guest.invoices}
                </h1>
                <div className="no-print flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={bookings.length === 0}
                    onClick={() => exportGuestInvoicesExcel(bookings, locale)}
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>{t.documents.statementExcel}</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={bookings.length === 0}
                    onClick={() =>
                      downloadGuestInvoicesPdf(
                        bookings,
                        dbUser.fullName || dbUser.email,
                        settings,
                      )
                    }
                  >
                    <FileDown className="w-4 h-4" />
                    <span>{t.documents.statementPdf}</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => window.print()}>
                    <Printer className="w-4 h-4" />
                    <span>{t.documents.printReport}</span>
                  </Button>
                </div>
              </div>

              <DataTable
                rows={bookings}
                rowKey={(b) => b.id}
                emptyMessage={t.guest.noBookings}
                columns={[
                  {
                    key: 'ref',
                    header: t.booking.bookingRef,
                    render: (b) => <span className="font-mono-tabular text-xs">{b.bookingRef}</span>,
                  },
                  {
                    key: 'tx',
                    header: 'Transaction',
                    render: (b) => <span className="font-mono-tabular text-xs">{b.transactionRef}</span>,
                  },
                  {
                    key: 'dates',
                    header: 'Dates',
                    render: (b) => (
                      <span className="text-xs">
                        {b.checkIn} → {b.checkOut}
                      </span>
                    ),
                  },
                  {
                    key: 'discount',
                    header: t.booking.discount,
                    align: 'end',
                    render: (b) => `-$${b.discountUsd}`,
                  },
                  {
                    key: 'total',
                    header: t.booking.total,
                    align: 'end',
                    render: (b) => <span className="font-semibold">${b.totalPriceUsd}</span>,
                  },
                  {
                    key: 'status',
                    header: 'Status',
                    render: (b) => <StatusText status={b.paymentStatus ?? 'PAID'} />,
                  },
                  {
                    key: 'folio',
                    header: 'Folio',
                    align: 'end',
                    render: (b) => (
                      <div className="inline-flex items-center gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => setInvoiceBooking(b)}>
                          View
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => downloadBookingFolioPdf(b, settings)}
                          title={t.documents.downloadPdf}
                          aria-label={t.documents.downloadPdf}
                        >
                          <FileDown className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => triggerBookingReceiptPrint(b)}
                          title={t.documents.printReceipt}
                          aria-label={t.documents.printReceipt}
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    ),
                  },
                ]}
              />
            </div>
          )}

          {tab === 'reviews' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <SurfaceCard className="lg:col-span-6 p-6">
                <form onSubmit={handleReviewSubmit} className="space-y-4">
                  <h2 className="font-display text-2xl font-semibold">{t.guest.writeReview}</h2>

                  {bookings.length > 0 && (
                    <Dropdown<string>
                      className="w-full"
                      value={reviewForm.bookingId}
                      onChange={(val) => setReviewForm((p) => ({ ...p, bookingId: val }))}
                      options={[
                        { value: '', label: 'Select stay (optional)' },
                        ...bookings.map((b) => ({
                          value: String(b.id),
                          label: `${b.bookingRef} — ${pickLocalized(b.roomTypeName, locale)}`,
                        })),
                      ]}
                      ariaLabel="Select stay"
                    />
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Overall (1–10)">
                      <NumberStepper
                        className="w-full"
                        min={1}
                        max={10}
                        value={reviewForm.rating}
                        onChange={(val) => setReviewForm((p) => ({ ...p, rating: val }))}
                        ariaLabel="Overall rating"
                      />
                    </Field>
                    <Field label="Country Code">
                      <Input
                        type="text"
                        maxLength={4}
                        value={reviewForm.country}
                        onChange={(e) =>
                          setReviewForm((p) => ({ ...p, country: e.target.value.toUpperCase() }))
                        }
                      />
                    </Field>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <Field label={locale === 'ar' ? 'النظافة' : 'Cleanliness'}>
                      <NumberStepper
                        size="sm"
                        className="w-full"
                        min={1}
                        max={10}
                        value={reviewForm.cleanlinessScore}
                        onChange={(v) => setReviewForm((p) => ({ ...p, cleanlinessScore: v }))}
                        ariaLabel="Cleanliness score"
                      />
                    </Field>
                    <Field label={locale === 'ar' ? 'الموقع' : 'Location'}>
                      <NumberStepper
                        size="sm"
                        className="w-full"
                        min={1}
                        max={10}
                        value={reviewForm.locationScore}
                        onChange={(v) => setReviewForm((p) => ({ ...p, locationScore: v }))}
                        ariaLabel="Location score"
                      />
                    </Field>
                    <Field label={locale === 'ar' ? 'الموظفون' : 'Staff'}>
                      <NumberStepper
                        size="sm"
                        className="w-full"
                        min={1}
                        max={10}
                        value={reviewForm.staffScore}
                        onChange={(v) => setReviewForm((p) => ({ ...p, staffScore: v }))}
                        ariaLabel="Staff score"
                      />
                    </Field>
                    <Field label={locale === 'ar' ? 'الإفطار' : 'Breakfast'}>
                      <NumberStepper
                        size="sm"
                        className="w-full"
                        min={1}
                        max={10}
                        value={reviewForm.breakfastScore}
                        onChange={(v) => setReviewForm((p) => ({ ...p, breakfastScore: v }))}
                        ariaLabel="Breakfast score"
                      />
                    </Field>
                  </div>

                  <Textarea
                    rows={4}
                    required
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm((p) => ({ ...p, comment: e.target.value }))}
                    placeholder="Share your thoughts on cleanliness, Cairo location, staff, and breakfast..."
                  />

                  <Button type="submit">{t.guest.submitReview}</Button>
                </form>
              </SurfaceCard>

              <div className="lg:col-span-6 space-y-3">
                <h2 className="font-display text-2xl font-semibold">{t.guest.reviews}</h2>
                {reviews.map((rev) => (
                  <SurfaceCard key={rev.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="font-semibold">
                        {rev.rating}/10 · Clean {rev.cleanlinessScore} · Loc {rev.locationScore} · Staff{' '}
                        {rev.staffScore}
                      </span>
                      <StatusText status={rev.status} />
                    </div>
                    <p className="text-sm text-stone-700 dark:text-stone-300">{rev.comment}</p>
                  </SurfaceCard>
                ))}
              </div>
            </div>
          )}

          {tab === 'profile' && (
            <div className="max-w-xl space-y-8">
              <SurfaceCard className="p-6">
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <h2 className="font-display text-2xl font-semibold">{t.guest.profile}</h2>
                  <Field label={t.booking.guestName}>
                    <Input
                      type="text"
                      value={profileForm.fullName}
                      onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                    />
                  </Field>
                  <Field label={t.booking.guestPhone}>
                    <Input
                      type="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                      className="tabular-nums"
                    />
                  </Field>
                  <Field label="Language">
                    <Dropdown<LocaleCode>
                      className="w-full"
                      value={profileForm.preferredLocale}
                      onChange={(val) => setProfileForm((p) => ({ ...p, preferredLocale: val }))}
                      options={LOCALE_OPTIONS.map((o) => ({ value: o.code, label: o.native }))}
                      ariaLabel="Preferred language"
                    />
                  </Field>
                  <Button type="submit">{t.guest.saveProfile}</Button>
                </form>
              </SurfaceCard>

              <SurfaceCard className="p-6 border-red-300 dark:border-red-900/50 space-y-3">
                <div className="flex items-center gap-2 text-red-700 dark:text-red-400 font-semibold text-sm">
                  <ShieldAlert className="w-4 h-4" />
                  <span>GDPR Privacy Erasure</span>
                </div>
                <Button variant="danger" size="sm" onClick={() => setDeleteDialogOpen(true)}>
                  {t.guest.deleteAccount}
                </Button>
              </SurfaceCard>
            </div>
          )}
        </>
      )}

      <Modal
        open={Boolean(modifyTarget)}
        onClose={() => setModifyTarget(null)}
        title={t.guest.modifyBooking}
        subtitle={modifyTarget?.bookingRef}
        maxWidthClass="max-w-lg"
      >
        {modifyTarget && (
          <form onSubmit={handleModifySubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label={t.hero.checkIn}>
                <DatePicker
                  size="sm"
                  value={modifyForm.checkIn}
                  minDate={todayIso}
                  rangeStart={modifyForm.checkIn}
                  rangeEnd={modifyForm.checkOut}
                  locale={locale}
                  onChange={(nextIn) =>
                    setModifyForm((p) => ({
                      ...p,
                      checkIn: nextIn,
                      checkOut: p.checkOut <= nextIn ? addDays(nextIn, 1) : p.checkOut,
                    }))
                  }
                  ariaLabel="New check-in date"
                />
              </Field>
              <Field label={t.hero.checkOut}>
                <DatePicker
                  size="sm"
                  align="end"
                  value={modifyForm.checkOut}
                  minDate={addDays(modifyForm.checkIn, 1)}
                  rangeStart={modifyForm.checkIn}
                  rangeEnd={modifyForm.checkOut}
                  locale={locale}
                  onChange={(nextOut) => setModifyForm((p) => ({ ...p, checkOut: nextOut }))}
                  ariaLabel="New check-out date"
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label={t.hero.guests}>
                <NumberStepper
                  size="sm"
                  className="w-full"
                  min={1}
                  max={4}
                  value={modifyForm.guestsCount}
                  onChange={(val) => setModifyForm((p) => ({ ...p, guestsCount: val }))}
                  ariaLabel="Guests count"
                />
              </Field>
              <Field label={t.booking.guestPhone}>
                <Input
                  type="tel"
                  value={modifyForm.guestPhone}
                  onChange={(e) => setModifyForm((p) => ({ ...p, guestPhone: e.target.value }))}
                  className="h-9 text-xs tabular-nums"
                />
              </Field>
            </div>

            <Field label={t.booking.specialRequests}>
              <Textarea
                rows={3}
                value={modifyForm.specialRequests}
                onChange={(e) => setModifyForm((p) => ({ ...p, specialRequests: e.target.value }))}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setModifyTarget(null)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" loading={savingModify}>
                {t.common.save}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(invoiceBooking)}
        onClose={() => setInvoiceBooking(null)}
        title={`Folio · ${invoiceBooking?.bookingRef ?? ''}`}
        subtitle={settings?.brandName ?? 'Midtown Suites Cairo'}
        maxWidthClass="max-w-lg"
      >
        {invoiceBooking && (
          <div className="space-y-4 text-sm tabular-nums">
            <div className="border-b border-stone-200 dark:border-zinc-800 pb-3 space-y-1 text-xs text-stone-600 dark:text-stone-400">
              <p className="font-semibold text-stone-900 dark:text-stone-100">
                {invoiceBooking.guestName} ({invoiceBooking.guestEmail})
              </p>
              <p>{settings ? pickLocalized(settings.address, locale) : ''}</p>
              <p>
                {pickLocalized(invoiceBooking.roomTypeName, locale)} · Room #
                {invoiceBooking.roomNumber ?? 'TBA'}
              </p>
            </div>

            <div className="space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between">
                <span className="text-stone-500">Stay Window</span>
                <span>
                  {invoiceBooking.checkIn} → {invoiceBooking.checkOut}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Transaction Ref</span>
                <span className="font-mono-tabular">{invoiceBooking.transactionRef}</span>
              </div>
              {invoiceBooking.discountUsd > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Promo ({invoiceBooking.couponCode})</span>
                  <span>-${invoiceBooking.discountUsd}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-base pt-2 border-t border-stone-200 dark:border-zinc-800">
                <span>{t.booking.total}</span>
                <span>${invoiceBooking.totalPriceUsd}</span>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadBookingFolioPdf(invoiceBooking, settings)}
              >
                <FileDown className="w-4 h-4" />
                <span>{t.documents.downloadPdf}</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => triggerBookingReceiptPrint(invoiceBooking)}
              >
                <Printer className="w-4 h-4" />
                <span>{t.documents.printReceipt}</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={cancelTargetId !== null}
        onClose={() => setCancelTargetId(null)}
        onConfirm={() => {
          if (cancelTargetId !== null) handleCancelBooking(cancelTargetId);
        }}
        title={t.guest.cancelBooking}
        description={
          locale === 'ar'
            ? 'هل ترغب في إلغاء هذا الحجز وتحرير الغرفة؟'
            : 'Are you sure you want to cancel this reservation?'
        }
        confirmLabel={t.guest.cancelBooking}
        cancelLabel={t.common.cancel}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeleteAccount}
        title={t.guest.deleteAccount}
        description={t.guest.deleteConfirm}
        confirmLabel={t.guest.deleteAccount}
        cancelLabel={t.common.cancel}
      />
    </PortalShell>
  );
}
