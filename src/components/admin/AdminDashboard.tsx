import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BedDouble,
  ClipboardList,
  Download,
  FileDown,
  FileEdit,
  FileSpreadsheet,
  History,
  Inbox,
  LayoutDashboard,
  LogIn,
  MessageSquare,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Settings,
  Users,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext.tsx';
import { LOCALE_OPTIONS, pickLocalized } from '../../i18n/translations.ts';
import {
  downloadAdminReportPdf,
  downloadBookingFolioPdf,
  exportAdminOperationsWorkbook,
  exportBookingsCsv,
  exportBookingsExcel,
  exportFinancialSummaryCsv,
} from '../../lib/documents.ts';
import { authFetch } from '../../lib/firebase.ts';
import {
  triggerAdminReportPrint,
  triggerBookingReceiptPrint,
} from '../shared/PrintReceiptHost.tsx';
import type {
  AdminOverviewDTO,
  AuditLogDTO,
  BookingDTO,
  BookingStatus,
  ContactInquiryDTO,
  ContentPageDTO,
  CouponDTO,
  DiscountType,
  InquiryStatus,
  LocaleCode,
  ReviewDTO,
  ReviewStatus,
  RoomStatus,
  RoomTypeDTO,
  RoomUnitDTO,
  SeasonalRateDTO,
  UserProfileDTO,
  UserRole,
} from '../../types/hotel.ts';
import {
  Button,
  ConfirmDialog,
  DataTable,
  DatePicker,
  Dropdown,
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

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'rooms'
  | 'inquiries'
  | 'reviews'
  | 'cms'
  | 'users'
  | 'audit'
  | 'settings';

const BOOKING_STATUS_OPTIONS: Array<{ value: BookingStatus; label: string }> = [
  { value: 'PENDING', label: 'PENDING' },
  { value: 'CONFIRMED', label: 'CONFIRMED' },
  { value: 'COMPLETED', label: 'COMPLETED' },
  { value: 'CANCELLED', label: 'CANCELLED' },
];

const ROOM_STATUS_OPTIONS: Array<{ value: RoomStatus; label: string }> = [
  { value: 'AVAILABLE', label: 'AVAILABLE' },
  { value: 'MAINTENANCE', label: 'MAINTENANCE' },
  { value: 'OUT_OF_SERVICE', label: 'OUT_OF_SERVICE' },
];

const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: 'GUEST', label: 'GUEST' },
  { value: 'STAFF', label: 'STAFF' },
  { value: 'MANAGER', label: 'MANAGER' },
  { value: 'SUPER_ADMIN', label: 'SUPER_ADMIN' },
];

const INQUIRY_STATUS_OPTIONS: Array<{ value: InquiryStatus; label: string }> = [
  { value: 'NEW', label: 'NEW' },
  { value: 'IN_PROGRESS', label: 'IN_PROGRESS' },
  { value: 'RESOLVED', label: 'RESOLVED' },
];

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function AdminDashboard() {
  const {
    t,
    locale,
    setLocale,
    theme,
    toggleTheme,
    setPortal,
    dbUser,
    authLoading,
    signIn,
    signOut,
    settings,
    contentPages,
    refreshCatalog,
    notify,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverviewDTO | null>(null);
  const [bookings, setBookings] = useState<BookingDTO[]>([]);
  const [rooms, setRooms] = useState<RoomUnitDTO[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomTypeDTO[]>([]);
  const [seasonalRates, setSeasonalRates] = useState<SeasonalRateDTO[]>([]);
  const [coupons, setCoupons] = useState<CouponDTO[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiryDTO[]>([]);
  const [reviews, setReviews] = useState<ReviewDTO[]>([]);
  const [usersList, setUsersList] = useState<UserProfileDTO[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogDTO[]>([]);
  const [loading, setLoading] = useState(false);

  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'ALL' | BookingStatus>('ALL');
  const [bookingDateFrom, setBookingDateFrom] = useState('');
  const [bookingDateTo, setBookingDateTo] = useState('');
  const [bookingView, setBookingView] = useState<'kanban' | 'table'>('kanban');
  const [inspectedBooking, setInspectedBooking] = useState<BookingDTO | null>(null);
  const [deskModalOpen, setDeskModalOpen] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);
  const [deskForm, setDeskForm] = useState({
    roomTypeId: 1,
    checkIn: todayIso,
    checkOut: addDays(todayIso, 2),
    guestsCount: 1,
    guestName: '',
    guestEmail: '',
    guestPhone: '',
    specialRequests: '',
    paymentProvider: 'PAY_AT_HOTEL',
  });

  const [priceDrafts, setPriceDrafts] = useState<Record<number, number>>({});
  const [rateForm, setRateForm] = useState({
    roomTypeId: 1,
    title: '',
    startDate: '2027-03-01',
    endDate: '2027-03-31',
    priceOverrideUsd: 140,
  });

  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'PERCENTAGE' as DiscountType,
    value: 10,
    validFrom: todayIso,
    validTo: '2028-12-31',
  });
  const [deleteRateId, setDeleteRateId] = useState<number | null>(null);

  const [inspectedRoom, setInspectedRoom] = useState<RoomUnitDTO | null>(null);
  const [roomNoteDraft, setRoomNoteDraft] = useState('');

  const [inquiryFilter, setInquiryFilter] = useState<'ALL' | InquiryStatus>('ALL');
  const [reviewFilter, setReviewFilter] = useState<'ALL' | ReviewStatus>('ALL');
  const [auditSearch, setAuditSearch] = useState('');

  const [cmsSlug, setCmsSlug] = useState('about');
  const [cmsLocale, setCmsLocale] = useState<LocaleCode>('ar');
  const [cmsPagesDraft, setCmsPagesDraft] = useState<ContentPageDTO[]>([]);

  const [settingsDraft, setSettingsDraft] = useState({
    brandName: settings?.brandName ?? 'Midtown Suites Cairo',
    checkInTime: settings?.checkInTime ?? '15:00',
    checkOutTime: settings?.checkOutTime ?? '11:00',
    contactEmail: settings?.contactEmail ?? '',
    contactPhone: settings?.contactPhone ?? '',
    airportTransferFeeUsd: settings?.airportTransferFeeUsd ?? 35,
  });

  useEffect(() => {
    setCmsPagesDraft(contentPages);
  }, [contentPages]);

  useEffect(() => {
    if (settings) {
      setSettingsDraft({
        brandName: settings.brandName,
        checkInTime: settings.checkInTime,
        checkOutTime: settings.checkOutTime,
        contactEmail: settings.contactEmail,
        contactPhone: settings.contactPhone,
        airportTransferFeeUsd: settings.airportTransferFeeUsd,
      });
    }
  }, [settings]);

  const isStaff = Boolean(dbUser && dbUser.role !== 'GUEST');
  const isManager = Boolean(dbUser && (dbUser.role === 'MANAGER' || dbUser.role === 'SUPER_ADMIN'));
  const isSuperAdmin = Boolean(dbUser && dbUser.role === 'SUPER_ADMIN');

  const loadAdminData = useCallback(async () => {
    if (!isStaff) return;
    setLoading(true);
    try {
      const [ovRes, bRes, rRes, revRes, inqRes] = await Promise.all([
        authFetch('/api/admin/overview'),
        authFetch('/api/admin/bookings'),
        authFetch('/api/admin/rooms'),
        authFetch('/api/admin/reviews'),
        authFetch('/api/admin/inquiries'),
      ]);

      if (ovRes.ok) setOverview((await ovRes.json()).overview);
      if (bRes.ok) setBookings((await bRes.json()).bookings ?? []);
      if (rRes.ok) {
        const rData = await rRes.json();
        setRooms(rData.rooms ?? []);
        setRoomTypes(rData.roomTypes ?? []);
        setSeasonalRates(rData.seasonalRates ?? []);
        setCoupons(rData.coupons ?? []);
        if (rData.roomTypes?.[0]) {
          setRateForm((p) => ({ ...p, roomTypeId: rData.roomTypes[0].id }));
          setDeskForm((p) => ({ ...p, roomTypeId: rData.roomTypes[0].id }));
        }
      }
      if (revRes.ok) setReviews((await revRes.json()).reviews ?? []);
      if (inqRes.ok) setInquiries((await inqRes.json()).inquiries ?? []);

      if (isManager) {
        const [uRes, aRes] = await Promise.all([
          authFetch('/api/admin/users'),
          authFetch('/api/admin/audit-logs'),
        ]);
        if (uRes.ok) setUsersList((await uRes.json()).users ?? []);
        if (aRes.ok) setAuditLogs((await aRes.json()).logs ?? []);
      }
    } catch {
      notify('Failed to refresh operations data', 'error');
    } finally {
      setLoading(false);
    }
  }, [isStaff, isManager, notify]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingStatusFilter !== 'ALL' && b.status !== bookingStatusFilter) return false;
      if (bookingDateFrom && b.checkIn < bookingDateFrom) return false;
      if (bookingDateTo && b.checkIn > bookingDateTo) return false;
      if (!q) return true;
      return (
        b.bookingRef.toLowerCase().includes(q) ||
        b.guestName.toLowerCase().includes(q) ||
        b.guestEmail.toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingSearch, bookingStatusFilter, bookingDateFrom, bookingDateTo]);

  const hasBookingFilters = Boolean(
    bookingSearch.trim() ||
      bookingStatusFilter !== 'ALL' ||
      bookingDateFrom ||
      bookingDateTo,
  );

  const resetBookingFilters = () => {
    setBookingSearch('');
    setBookingStatusFilter('ALL');
    setBookingDateFrom('');
    setBookingDateTo('');
  };

  const todayArrivals = useMemo(
    () => bookings.filter((b) => b.checkIn === todayIso && b.status !== 'CANCELLED'),
    [bookings, todayIso],
  );
  const todayDepartures = useMemo(
    () => bookings.filter((b) => b.checkOut === todayIso && b.status === 'CONFIRMED'),
    [bookings, todayIso],
  );

  const filteredInquiries = useMemo(() => {
    if (inquiryFilter === 'ALL') return inquiries;
    return inquiries.filter((i) => i.status === inquiryFilter);
  }, [inquiries, inquiryFilter]);

  const filteredReviews = useMemo(() => {
    if (reviewFilter === 'ALL') return reviews;
    return reviews.filter((r) => r.status === reviewFilter);
  }, [reviews, reviewFilter]);

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (l) =>
        l.action.toLowerCase().includes(q) ||
        l.actorEmail.toLowerCase().includes(q) ||
        l.entity.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q),
    );
  }, [auditLogs, auditSearch]);

  const handleBookingStatus = async (
    bookingId: number,
    status: BookingStatus,
    roomId?: number | null,
  ) => {
    const res = await authFetch(`/api/admin/bookings/${bookingId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, roomId }),
    });
    if (res.ok) {
      const updated = (await res.json()).booking;
      if (inspectedBooking?.id === bookingId) setInspectedBooking(updated);
      await loadAdminData();
      notify(`Booking #${bookingId} -> ${status}`, 'success');
    } else {
      notify('Failed to update booking status', 'error');
    }
  };

  const handleCreateDeskBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/bookings', {
      method: 'POST',
      body: JSON.stringify(deskForm),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Failed to create booking', 'error');
      return;
    }
    setDeskModalOpen(false);
    setDeskForm((p) => ({
      ...p,
      guestName: '',
      guestEmail: '',
      guestPhone: '',
      specialRequests: '',
    }));
    await loadAdminData();
    await refreshCatalog();
    notify(`Desk booking ${data.booking.bookingRef} confirmed`, 'success');
  };

  const handleRoomStatus = async (roomId: number, status: RoomStatus, notes?: string) => {
    const res = await authFetch(`/api/admin/rooms/${roomId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    });
    if (res.ok) {
      await loadAdminData();
      notify('Room unit updated', 'success');
    }
  };

  const handleUpdateRoomPrice = async (roomTypeId: number, fallbackPrice: number) => {
    const val = priceDrafts[roomTypeId] ?? fallbackPrice;
    if (!val || val <= 0) return;
    const res = await authFetch(`/api/admin/room-types/${roomTypeId}/price`, {
      method: 'PATCH',
      body: JSON.stringify({ basePriceUsd: val }),
    });
    if (res.ok) {
      await loadAdminData();
      await refreshCatalog();
      notify('Nightly rate updated', 'success');
    } else {
      notify('Manager role required to edit pricing', 'error');
    }
  };

  const handleAddSeasonalRate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/seasonal-rates', {
      method: 'POST',
      body: JSON.stringify({
        roomTypeId: Number(rateForm.roomTypeId),
        title: rateForm.title,
        startDate: rateForm.startDate,
        endDate: rateForm.endDate,
        priceOverrideUsd: rateForm.priceOverrideUsd,
      }),
    });
    if (res.ok) {
      setRateForm((p) => ({ ...p, title: '' }));
      await loadAdminData();
      notify('Seasonal rate created', 'success');
    } else {
      notify('Failed to create seasonal rate', 'error');
    }
  };

  const handleDeleteSeasonalRate = async (rateId: number) => {
    const res = await authFetch(`/api/admin/seasonal-rates/${rateId}`, { method: 'DELETE' });
    if (res.ok) {
      await loadAdminData();
      notify('Seasonal rate removed', 'info');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(couponForm),
    });
    if (res.ok) {
      setCouponForm((p) => ({ ...p, code: '' }));
      await loadAdminData();
      notify('Promo coupon created', 'success');
    } else {
      notify('Manager role required or duplicate code', 'error');
    }
  };

  const handleToggleCoupon = async (couponId: number, isActive: boolean) => {
    const res = await authFetch(`/api/admin/coupons/${couponId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
    if (res.ok) {
      await loadAdminData();
      notify(isActive ? 'Coupon activated' : 'Coupon deactivated', 'info');
    }
  };

  const handleInquiryStatus = async (inquiryId: number, status: InquiryStatus) => {
    const res = await authFetch(`/api/admin/inquiries/${inquiryId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadAdminData();
      notify(`Inquiry -> ${status}`, 'success');
    }
  };

  const handleModerateReview = async (reviewId: number, status: 'APPROVED' | 'REJECTED') => {
    const res = await authFetch(`/api/admin/reviews/${reviewId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadAdminData();
      await refreshCatalog();
      notify(`Review ${status.toLowerCase()}`, 'success');
    }
  };

  const handleSaveCms = async () => {
    const activePage = cmsPagesDraft.find((p) => p.slug === cmsSlug);
    if (!activePage) return;
    const res = await authFetch(`/api/admin/content/${cmsSlug}`, {
      method: 'PUT',
      body: JSON.stringify({ title: activePage.title, body: activePage.body }),
    });
    if (res.ok) {
      await refreshCatalog();
      notify('Multilingual page saved', 'success');
    } else {
      notify('Manager role required for CMS updates', 'error');
    }
  };

  const handleRoleChange = async (userId: number, role: UserRole) => {
    const res = await authFetch(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      await loadAdminData();
      notify(`Role updated to ${role}`, 'success');
    } else {
      notify('SuperAdmin privileges required', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settingsDraft),
    });
    if (res.ok) {
      await refreshCatalog();
      notify('Hotel settings saved', 'success');
    } else {
      notify('SuperAdmin privileges required', 'error');
    }
  };

  const handleExportWorkbook = () => {
    exportAdminOperationsWorkbook({
      overview,
      bookings: filteredBookings,
      rooms,
      roomTypes,
      seasonalRates,
      coupons,
      inquiries,
      reviews,
      auditLogs,
      locale,
    });
    notify(t.documents.exportFullWorkbook, 'success');
  };

  const handleExportExcel = () => {
    exportBookingsExcel(filteredBookings, locale);
    notify(t.documents.exportExcel, 'success');
  };

  const handleExportPdfReport = () => {
    downloadAdminReportPdf(overview, filteredBookings, settings);
    notify(t.documents.exportPdfReport, 'success');
  };

  const handleExportCsv = () => {
    exportBookingsCsv(filteredBookings, locale);
    notify(t.admin.exportCsv, 'success');
  };

  const handleExportFinancialCsv = () => {
    exportFinancialSummaryCsv(overview, filteredBookings, locale);
    notify(t.documents.exportFinancialCsv, 'success');
  };

  const navItems = [
    { id: 'overview' as const, label: t.admin.overview, icon: LayoutDashboard },
    { id: 'bookings' as const, label: t.admin.bookings, icon: ClipboardList },
    { id: 'rooms' as const, label: t.admin.roomsPricing, icon: BedDouble },
    { id: 'inquiries' as const, label: t.admin.inquiries, icon: Inbox },
    { id: 'reviews' as const, label: t.admin.reviews, icon: MessageSquare },
    { id: 'cms' as const, label: t.admin.cms, icon: FileEdit },
    { id: 'users' as const, label: t.admin.users, icon: Users },
    { id: 'audit' as const, label: t.admin.auditLog, icon: History },
    { id: 'settings' as const, label: t.admin.settings, icon: Settings },
  ];

  const activeCmsPage = cmsPagesDraft.find((p) => p.slug === cmsSlug);

  return (
    <PortalShell
      portalTitle={t.portals.adminDashboard}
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
        <Button variant="outline" size="sm" className="w-full" onClick={() => setPortal('guest')}>
          {t.portals.guestPortal}
        </Button>
      }
      headerActions={
        <div className="hidden lg:flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={handleExportExcel}>
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{t.documents.exportExcel}</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportPdfReport}>
            <FileDown className="w-3.5 h-3.5" />
            <span>PDF</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="w-3.5 h-3.5" />
            <span>{t.admin.exportCsv}</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportFinancialCsv}>
            <Download className="w-3.5 h-3.5" />
            <span>{t.documents.exportFinancialCsv}</span>
          </Button>
        </div>
      }
    >
      {authLoading ? (
        <div className="p-8 text-sm text-stone-500">{t.common.loading}</div>
      ) : !dbUser ? (
        <SurfaceCard className="max-w-md mx-auto mt-12 p-8 text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold">{t.portals.adminDashboard}</h2>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Sign in with your Google account to access hotel operations.
          </p>
          <Button className="w-full" onClick={signIn}>
            <LogIn className="w-4 h-4" />
            <span>{t.portals.signIn}</span>
          </Button>
        </SurfaceCard>
      ) : !isStaff ? (
        <SurfaceCard className="max-w-md mx-auto mt-12 p-8 text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold">Staff Role Required</h2>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Your current role is <strong>{dbUser.role}</strong>. Ask a SuperAdmin to assign Staff,
            Manager, or SuperAdmin access.
          </p>
          <Button onClick={() => setPortal('guest')}>{t.portals.guestPortal}</Button>
        </SurfaceCard>
      ) : loading && !overview ? (
        <div className="p-8 text-sm text-stone-500">{t.common.loading}</div>
      ) : (
        <>
          {tab === 'overview' && overview && (
            <div className="space-y-8">
              <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-stone-200 dark:border-zinc-800">
                <h1 className="font-display text-2xl sm:text-3xl font-semibold">{t.admin.overview}</h1>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" size="sm" onClick={handleExportFinancialCsv}>
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.documents.exportFinancialCsv}</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleExportCsv}>
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.admin.exportCsv}</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleExportWorkbook}>
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>{t.documents.exportFullWorkbook}</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleExportPdfReport}>
                    <FileDown className="w-3.5 h-3.5" />
                    <span>{t.documents.exportPdfReport}</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => triggerAdminReportPrint(overview, filteredBookings)}
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{t.documents.printReport}</span>
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                <StatCard
                  label={t.admin.occupancy}
                  value={`${overview.occupancyRate}%`}
                  hint={`${overview.occupiedToday} / ${overview.totalRooms} units`}
                />
                <StatCard
                  label={t.admin.totalRevenue}
                  value={`$${overview.totalRevenueUsd}`}
                  accent
                />
                <StatCard label={t.admin.adr} value={`$${overview.adrUsd}`} />
                <StatCard label={t.admin.revPar} value={`$${overview.revParUsd}`} />
                <StatCard label={t.admin.activeBookings} value={overview.confirmedBookings} />
                <StatCard
                  label={t.admin.openInquiries}
                  value={overview.openInquiries}
                  hint={`${overview.pendingReviews} reviews`}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <SurfaceCard className="p-5">
                  <h3 className="text-sm font-semibold mb-4">Revenue by Month (USD)</h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.revenueByMonth}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="month" fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip />
                        <Bar dataKey="revenue" fill="#b45309" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </SurfaceCard>

                <SurfaceCard className="p-5">
                  <h3 className="text-sm font-semibold mb-4">Bookings by Room Type</h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.bookingsByRoomType}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="name" fontSize={11} />
                        <YAxis fontSize={12} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#44403c" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </SurfaceCard>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold">
                    Arrivals Today ({todayArrivals.length})
                  </h3>
                  <DataTable
                    compact
                    rows={todayArrivals}
                    rowKey={(b) => b.id}
                    emptyMessage="No scheduled arrivals today."
                    columns={[
                      { key: 'ref', header: 'Ref', render: (b) => <span className="font-mono-tabular text-xs">{b.bookingRef}</span> },
                      { key: 'guest', header: 'Guest', render: (b) => b.guestName },
                      { key: 'unit', header: 'Unit', render: (b) => `#${b.roomNumber ?? 'TBA'}` },
                      { key: 'status', header: 'Status', render: (b) => <StatusText status={b.status} /> },
                    ]}
                  />
                </div>
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold">
                    Departures Today ({todayDepartures.length})
                  </h3>
                  <DataTable
                    compact
                    rows={todayDepartures}
                    rowKey={(b) => b.id}
                    emptyMessage="No scheduled departures today."
                    columns={[
                      { key: 'ref', header: 'Ref', render: (b) => <span className="font-mono-tabular text-xs">{b.bookingRef}</span> },
                      { key: 'guest', header: 'Guest', render: (b) => b.guestName },
                      { key: 'unit', header: 'Unit', render: (b) => `#${b.roomNumber ?? 'TBA'}` },
                      { key: 'status', header: 'Status', render: (b) => <StatusText status={b.status} /> },
                    ]}
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'bookings' && (
            <div className="space-y-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3 flex-1">
                    <div className="relative flex-1 min-w-[200px] max-w-xs">
                      <Search className="w-4 h-4 text-stone-400 absolute top-3 start-3 pointer-events-none" />
                      <Input
                        type="text"
                        value={bookingSearch}
                        onChange={(e) => setBookingSearch(e.target.value)}
                        placeholder="Search ref, guest, email..."
                        className="ps-9 text-xs"
                      />
                    </div>
                    <SegmentedTabs<'ALL' | BookingStatus>
                      value={bookingStatusFilter}
                      onChange={setBookingStatusFilter}
                      items={[
                        { value: 'ALL', label: 'All' },
                        { value: 'PENDING', label: 'PENDING' },
                        { value: 'CONFIRMED', label: 'CONFIRMED' },
                        { value: 'COMPLETED', label: 'COMPLETED' },
                        { value: 'CANCELLED', label: 'CANCELLED' },
                      ]}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <SegmentedTabs<'kanban' | 'table'>
                      value={bookingView}
                      onChange={setBookingView}
                      items={[
                        { value: 'kanban', label: 'Kanban' },
                        { value: 'table', label: 'Table' },
                      ]}
                    />
                    <Button size="sm" onClick={() => setDeskModalOpen(true)}>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Desk Booking</span>
                    </Button>
                  </div>
                </div>

                <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="w-40">
                      <DatePicker
                        size="sm"
                        value={bookingDateFrom}
                        placeholder="Check-in from"
                        locale={locale}
                        onChange={setBookingDateFrom}
                        ariaLabel="Filter check-in from"
                      />
                    </div>
                    <div className="w-40">
                      <DatePicker
                        size="sm"
                        value={bookingDateTo}
                        minDate={bookingDateFrom || undefined}
                        placeholder="Check-in to"
                        locale={locale}
                        onChange={setBookingDateTo}
                        ariaLabel="Filter check-in to"
                      />
                    </div>
                    {hasBookingFilters && (
                      <Button variant="outline" size="sm" onClick={resetBookingFilters}>
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{t.documents.resetFilters}</span>
                      </Button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" size="sm" onClick={handleExportExcel}>
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>{t.documents.exportExcel}</span>
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleExportPdfReport}>
                      <FileDown className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => triggerAdminReportPrint(overview, filteredBookings)}
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{t.documents.printReport}</span>
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleExportCsv}>
                      <Download className="w-3.5 h-3.5" />
                      <span>{t.admin.exportCsv}</span>
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleExportFinancialCsv}>
                      <Download className="w-3.5 h-3.5" />
                      <span>{t.documents.exportFinancialCsv}</span>
                    </Button>
                  </div>
                </div>
              </div>

              {bookingView === 'kanban' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                  {(['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] as BookingStatus[]).map((col) => {
                    const colItems = filteredBookings.filter((b) => b.status === col);
                    return (
                      <div
                        key={col}
                        className="p-3 rounded-xl border border-stone-200 dark:border-zinc-800 bg-stone-100/70 dark:bg-zinc-900/60 space-y-3"
                      >
                        <div className="flex items-center justify-between px-1">
                          <StatusText status={col} />
                          <span className="text-xs text-stone-500 tabular-nums">{colItems.length}</span>
                        </div>

                        <div className="space-y-2.5">
                          {colItems.map((b) => (
                            <SurfaceCard key={b.id} className="p-3.5 space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <button
                                  type="button"
                                  onClick={() => setInspectedBooking(b)}
                                  className="font-mono-tabular text-amber-800 dark:text-amber-400 hover:underline cursor-pointer"
                                >
                                  {b.bookingRef} · #{b.roomNumber ?? 'TBA'}
                                </button>
                                <span className="font-semibold tabular-nums">${b.totalPriceUsd}</span>
                              </div>
                              <p className="text-sm font-semibold truncate">{b.guestName}</p>
                              <p className="text-xs text-stone-500 tabular-nums">
                                {b.checkIn} → {b.checkOut}
                              </p>
                              <Dropdown<BookingStatus>
                                size="sm"
                                className="w-full"
                                value={b.status}
                                onChange={(val) => handleBookingStatus(b.id, val)}
                                options={BOOKING_STATUS_OPTIONS}
                                ariaLabel="Booking status"
                              />
                            </SurfaceCard>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <DataTable
                  compact
                  rows={filteredBookings}
                  rowKey={(b) => b.id}
                  columns={[
                    {
                      key: 'ref',
                      header: 'Ref',
                      render: (b) => (
                        <button
                          type="button"
                          onClick={() => setInspectedBooking(b)}
                          className="font-mono-tabular text-xs text-amber-800 dark:text-amber-400 hover:underline cursor-pointer"
                        >
                          {b.bookingRef}
                        </button>
                      ),
                    },
                    { key: 'guest', header: 'Guest', render: (b) => b.guestName },
                    {
                      key: 'room',
                      header: 'Room',
                      render: (b) => (
                        <span className="text-xs">
                          {pickLocalized(b.roomTypeName, locale)} (#{b.roomNumber ?? '-'})
                        </span>
                      ),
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
                      key: 'total',
                      header: 'Total',
                      align: 'end',
                      render: (b) => <span className="font-semibold">${b.totalPriceUsd}</span>,
                    },
                    {
                      key: 'status',
                      header: 'Status',
                      render: (b) => (
                        <Dropdown<BookingStatus>
                          size="sm"
                          align="end"
                          value={b.status}
                          onChange={(val) => handleBookingStatus(b.id, val)}
                          options={BOOKING_STATUS_OPTIONS}
                          ariaLabel="Booking status"
                        />
                      ),
                    },
                  ]}
                />
              )}
            </div>
          )}

          {tab === 'rooms' && (
            <div className="space-y-8">
              <div className="space-y-3">
                <h2 className="font-display text-2xl font-semibold">Room Types & Base Pricing</h2>
                <DataTable
                  rows={roomTypes}
                  rowKey={(rt) => rt.id}
                  columns={[
                    {
                      key: 'name',
                      header: 'Room Type',
                      render: (rt) => <span className="font-medium">{pickLocalized(rt.name, locale)}</span>,
                    },
                    {
                      key: 'capacity',
                      header: 'Capacity',
                      align: 'end',
                      render: (rt) => rt.capacity,
                    },
                    {
                      key: 'rate',
                      header: 'Current Rate (USD)',
                      align: 'end',
                      render: (rt) => <span className="font-semibold">${rt.basePriceUsd}</span>,
                    },
                    {
                      key: 'update',
                      header: 'Update Rate',
                      align: 'end',
                      render: (rt) => (
                        <div className="inline-flex items-center gap-2">
                          <NumberStepper
                            size="sm"
                            min={10}
                            max={5000}
                            step={5}
                            prefix="$"
                            value={priceDrafts[rt.id] ?? rt.basePriceUsd}
                            onChange={(val) => setPriceDrafts((p) => ({ ...p, [rt.id]: val }))}
                            className="w-32"
                            ariaLabel={`Price for ${rt.slug}`}
                          />
                          <Button size="sm" onClick={() => handleUpdateRoomPrice(rt.id, rt.basePriceUsd)}>
                            {t.common.save}
                          </Button>
                        </div>
                      ),
                    },
                  ]}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <SurfaceCard className="lg:col-span-5 p-5 space-y-6">
                  <form onSubmit={handleAddSeasonalRate} className="space-y-3">
                    <h3 className="text-base font-semibold">Add Seasonal Rate Override</h3>
                    <Dropdown<number>
                      className="w-full"
                      size="sm"
                      value={rateForm.roomTypeId}
                      onChange={(val) => setRateForm((p) => ({ ...p, roomTypeId: val }))}
                      options={roomTypes.map((rt) => ({
                        value: rt.id,
                        label: pickLocalized(rt.name, locale),
                      }))}
                      ariaLabel="Room type"
                    />
                    <Input
                      type="text"
                      required
                      placeholder="Season title (e.g. Ramadan Nights)"
                      value={rateForm.title}
                      onChange={(e) => setRateForm((p) => ({ ...p, title: e.target.value }))}
                      className="h-9 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <DatePicker
                        size="sm"
                        value={rateForm.startDate}
                        onChange={(val) => setRateForm((p) => ({ ...p, startDate: val }))}
                        rangeStart={rateForm.startDate}
                        rangeEnd={rateForm.endDate}
                        locale={locale}
                        ariaLabel="Season start date"
                      />
                      <DatePicker
                        size="sm"
                        align="end"
                        value={rateForm.endDate}
                        onChange={(val) => setRateForm((p) => ({ ...p, endDate: val }))}
                        minDate={rateForm.startDate}
                        rangeStart={rateForm.startDate}
                        rangeEnd={rateForm.endDate}
                        locale={locale}
                        ariaLabel="Season end date"
                      />
                    </div>
                    <Field label="Override Rate (USD)">
                      <NumberStepper
                        className="w-full"
                        size="sm"
                        min={10}
                        max={5000}
                        step={5}
                        prefix="$"
                        value={rateForm.priceOverrideUsd}
                        onChange={(val) => setRateForm((p) => ({ ...p, priceOverrideUsd: val }))}
                        ariaLabel="Seasonal rate price"
                      />
                    </Field>
                    <Button type="submit" size="sm">
                      Add Seasonal Rate
                    </Button>
                  </form>

                  <form
                    onSubmit={handleCreateCoupon}
                    className="space-y-3 pt-5 border-t border-stone-200 dark:border-zinc-800"
                  >
                    <h3 className="text-base font-semibold">Create Promo Coupon</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        type="text"
                        required
                        placeholder="CODE (e.g. NILE10)"
                        value={couponForm.code}
                        onChange={(e) =>
                          setCouponForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))
                        }
                        className="h-9 text-xs font-mono-tabular"
                      />
                      <Dropdown<DiscountType>
                        size="sm"
                        value={couponForm.discountType}
                        onChange={(val) => setCouponForm((p) => ({ ...p, discountType: val }))}
                        options={[
                          { value: 'PERCENTAGE', label: '% Percent' },
                          { value: 'FIXED', label: '$ Fixed USD' },
                        ]}
                        ariaLabel="Discount type"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <NumberStepper
                        size="sm"
                        className="w-full"
                        min={1}
                        max={500}
                        value={couponForm.value}
                        onChange={(val) => setCouponForm((p) => ({ ...p, value: val }))}
                        ariaLabel="Discount value"
                      />
                      <DatePicker
                        size="sm"
                        align="end"
                        value={couponForm.validTo}
                        onChange={(val) => setCouponForm((p) => ({ ...p, validTo: val }))}
                        locale={locale}
                        ariaLabel="Coupon expiry"
                      />
                    </div>
                    <Button type="submit" size="sm" variant="secondary">
                      Create Coupon
                    </Button>
                  </form>
                </SurfaceCard>

                <SurfaceCard className="lg:col-span-7 p-5 space-y-5">
                  <div>
                    <h3 className="text-base font-semibold mb-3">Physical Room Inventory</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {rooms.map((rm) => (
                        <div
                          key={rm.id}
                          className="p-3 rounded-lg border border-stone-200 dark:border-zinc-800 space-y-2"
                        >
                          <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                            <button
                              type="button"
                              onClick={() => {
                                setInspectedRoom(rm);
                                setRoomNoteDraft(rm.notes);
                              }}
                              className="hover:text-amber-700 dark:hover:text-amber-400 underline cursor-pointer"
                            >
                              #{rm.roomNumber}
                            </button>
                            <span>F{rm.floor}</span>
                          </div>
                          <Dropdown<RoomStatus>
                            size="sm"
                            className="w-full"
                            value={rm.status}
                            onChange={(val) => handleRoomStatus(rm.id, val)}
                            options={ROOM_STATUS_OPTIONS}
                            ariaLabel={`Room ${rm.roomNumber} status`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {seasonalRates.length > 0 && (
                    <div className="pt-4 border-t border-stone-200 dark:border-zinc-800 space-y-2">
                      <h4 className="text-xs font-semibold text-stone-500">Active Seasonal Overrides</h4>
                      {seasonalRates.map((sr) => (
                        <div
                          key={sr.id}
                          className="flex items-center justify-between text-xs tabular-nums py-1"
                        >
                          <span>
                            {sr.title} ({sr.startDate} → {sr.endDate}) · ${sr.priceOverrideUsd}
                          </span>
                          <button
                            type="button"
                            onClick={() => setDeleteRateId(sr.id)}
                            className="text-red-600 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {coupons.length > 0 && (
                    <div className="pt-4 border-t border-stone-200 dark:border-zinc-800 space-y-2">
                      <h4 className="text-xs font-semibold text-stone-500">Promo Coupons</h4>
                      {coupons.map((cp) => (
                        <div
                          key={cp.id}
                          className="flex items-center justify-between text-xs tabular-nums py-1.5"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-mono-tabular font-semibold">{cp.code}</span>
                            <span>
                              {cp.discountType === 'PERCENTAGE' ? `${cp.value}%` : `$${cp.value}`} · exp{' '}
                              {cp.validTo}
                            </span>
                            <StatusText status={cp.isActive ? 'ACTIVE' : 'INACTIVE'} />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleCoupon(cp.id, !cp.isActive)}
                            className="text-amber-800 dark:text-amber-400 hover:underline cursor-pointer"
                          >
                            {cp.isActive ? 'Pause' : 'Activate'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </SurfaceCard>
              </div>
            </div>
          )}

          {tab === 'inquiries' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold">{t.admin.inquiries}</h2>
                <SegmentedTabs<'ALL' | InquiryStatus>
                  value={inquiryFilter}
                  onChange={setInquiryFilter}
                  items={[
                    { value: 'ALL', label: 'All' },
                    { value: 'NEW', label: 'NEW' },
                    { value: 'IN_PROGRESS', label: 'IN_PROGRESS' },
                    { value: 'RESOLVED', label: 'RESOLVED' },
                  ]}
                />
              </div>

              <DataTable
                rows={filteredInquiries}
                rowKey={(inq) => inq.id}
                emptyMessage="No concierge inquiries recorded yet."
                columns={[
                  { key: 'guest', header: 'Guest', render: (inq) => <span className="font-semibold">{inq.fullName}</span> },
                  { key: 'email', header: 'Email', render: (inq) => <span className="font-mono-tabular text-xs">{inq.email}</span> },
                  { key: 'subject', header: 'Subject', render: (inq) => inq.subject },
                  { key: 'message', header: 'Message', render: (inq) => <span className="text-xs text-stone-600 dark:text-stone-400 max-w-xs block truncate">{inq.message}</span> },
                  {
                    key: 'status',
                    header: 'Status',
                    render: (inq) => (
                      <Dropdown<InquiryStatus>
                        size="sm"
                        align="end"
                        value={inq.status}
                        onChange={(val) => handleInquiryStatus(inq.id, val)}
                        options={INQUIRY_STATUS_OPTIONS}
                        ariaLabel={`Inquiry ${inq.id} status`}
                      />
                    ),
                  },
                ]}
              />
            </div>
          )}

          {tab === 'reviews' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold">{t.admin.reviews}</h2>
                <SegmentedTabs<'ALL' | ReviewStatus>
                  value={reviewFilter}
                  onChange={setReviewFilter}
                  items={[
                    { value: 'ALL', label: 'All' },
                    { value: 'PENDING', label: 'PENDING' },
                    { value: 'APPROVED', label: 'APPROVED' },
                    { value: 'REJECTED', label: 'REJECTED' },
                  ]}
                />
              </div>
              <div className="space-y-3">
                {filteredReviews.map((rev) => (
                  <SurfaceCard
                    key={rev.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 tabular-nums">
                        <span className="font-semibold text-stone-900 dark:text-stone-100">
                          {rev.authorName}
                        </span>
                        <span>{rev.rating}/10</span>
                        <span>
                          Clean {rev.cleanlinessScore} · Loc {rev.locationScore} · Staff {rev.staffScore}
                        </span>
                        <StatusText status={rev.status} />
                      </div>
                      <p className="text-sm text-stone-700 dark:text-stone-300">{rev.comment}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        className="bg-emerald-700 hover:bg-emerald-800 text-white"
                        onClick={() => handleModerateReview(rev.id, 'APPROVED')}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleModerateReview(rev.id, 'REJECTED')}
                      >
                        Reject
                      </Button>
                    </div>
                  </SurfaceCard>
                ))}
              </div>
            </div>
          )}

          {tab === 'cms' && activeCmsPage && (
            <SurfaceCard className="max-w-3xl p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold">{t.admin.cms}</h2>

              <div className="flex flex-wrap gap-3">
                <Dropdown
                  className="w-44"
                  value={cmsSlug}
                  onChange={setCmsSlug}
                  options={cmsPagesDraft.map((p) => ({ value: p.slug, label: p.slug }))}
                  ariaLabel="Content page slug"
                />

                <Dropdown<LocaleCode>
                  className="w-44"
                  value={cmsLocale}
                  onChange={setCmsLocale}
                  options={LOCALE_OPTIONS.map((o) => ({ value: o.code, label: o.native }))}
                  ariaLabel="Content language"
                />
              </div>

              <Input
                type="text"
                value={activeCmsPage.title[cmsLocale]}
                onChange={(e) => {
                  const val = e.target.value;
                  setCmsPagesDraft((prev) =>
                    prev.map((p) =>
                      p.slug === cmsSlug ? { ...p, title: { ...p.title, [cmsLocale]: val } } : p,
                    ),
                  );
                }}
                className="font-semibold"
              />

              <Textarea
                rows={6}
                value={activeCmsPage.body[cmsLocale]}
                onChange={(e) => {
                  const val = e.target.value;
                  setCmsPagesDraft((prev) =>
                    prev.map((p) =>
                      p.slug === cmsSlug ? { ...p, body: { ...p.body, [cmsLocale]: val } } : p,
                    ),
                  );
                }}
              />

              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={handleSaveCms}>{t.common.save}</Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setCmsPagesDraft(contentPages);
                    notify(t.documents.reset, 'info');
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.documents.reset}</span>
                </Button>
              </div>
            </SurfaceCard>
          )}

          {tab === 'users' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold">{t.admin.users}</h2>
              <DataTable
                rows={usersList}
                rowKey={(u) => u.id}
                columns={[
                  { key: 'name', header: 'Name', render: (u) => u.fullName },
                  {
                    key: 'email',
                    header: 'Email',
                    render: (u) => <span className="font-mono-tabular text-xs">{u.email}</span>,
                  },
                  {
                    key: 'role',
                    header: 'Role',
                    render: (u) => (
                      <Dropdown<UserRole>
                        size="sm"
                        align="end"
                        disabled={!isSuperAdmin}
                        value={u.role}
                        onChange={(val) => handleRoleChange(u.id, val)}
                        options={ROLE_OPTIONS}
                        ariaLabel={`Role for ${u.email}`}
                      />
                    ),
                  },
                ]}
              />
            </div>
          )}

          {tab === 'audit' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold">{t.admin.auditLog}</h2>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-stone-400 absolute top-3 start-3 pointer-events-none" />
                    <Input
                      type="text"
                      value={auditSearch}
                      onChange={(e) => setAuditSearch(e.target.value)}
                      placeholder="Filter action, actor..."
                      className="ps-9 text-xs"
                    />
                  </div>
                  {auditSearch && (
                    <Button variant="outline" size="sm" onClick={() => setAuditSearch('')}>
                      <RotateCcw className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
              <DataTable
                compact
                rows={filteredAuditLogs}
                rowKey={(log) => log.id}
                columns={[
                  {
                    key: 'ts',
                    header: 'Timestamp',
                    render: (log) => (
                      <span className="font-mono-tabular text-xs">
                        {log.createdAt.slice(0, 19).replace('T', ' ')}
                      </span>
                    ),
                  },
                  { key: 'actor', header: 'Actor', render: (log) => log.actorEmail },
                  {
                    key: 'action',
                    header: 'Action',
                    render: (log) => <span className="font-semibold text-xs">{log.action}</span>,
                  },
                  {
                    key: 'entity',
                    header: 'Entity',
                    render: (log) => `${log.entity} #${log.entityId}`,
                  },
                  {
                    key: 'details',
                    header: 'Details',
                    render: (log) => <span className="text-stone-500">{log.details}</span>,
                  },
                ]}
              />
            </div>
          )}

          {tab === 'settings' && (
            <SurfaceCard className="max-w-xl p-6">
              <form onSubmit={handleSaveSettings} className="space-y-4">
                <h2 className="font-display text-2xl font-semibold">{t.admin.settings}</h2>
                <Field label="Brand Name">
                  <Input
                    type="text"
                    value={settingsDraft.brandName}
                    onChange={(e) => setSettingsDraft((p) => ({ ...p, brandName: e.target.value }))}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Check-in">
                    <Input
                      type="text"
                      value={settingsDraft.checkInTime}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, checkInTime: e.target.value }))}
                      className="tabular-nums"
                    />
                  </Field>
                  <Field label="Check-out">
                    <Input
                      type="text"
                      value={settingsDraft.checkOutTime}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, checkOutTime: e.target.value }))}
                      className="tabular-nums"
                    />
                  </Field>
                </div>
                <Field label="Contact Email">
                  <Input
                    type="email"
                    value={settingsDraft.contactEmail}
                    onChange={(e) => setSettingsDraft((p) => ({ ...p, contactEmail: e.target.value }))}
                  />
                </Field>
                <Field label="Contact Phone">
                  <Input
                    type="text"
                    value={settingsDraft.contactPhone}
                    onChange={(e) => setSettingsDraft((p) => ({ ...p, contactPhone: e.target.value }))}
                    className="tabular-nums"
                  />
                </Field>
                <Field label="Airport Transfer Fee (USD)">
                  <NumberStepper
                    className="w-44"
                    min={0}
                    max={500}
                    step={5}
                    prefix="$"
                    value={settingsDraft.airportTransferFeeUsd}
                    onChange={(val) =>
                      setSettingsDraft((p) => ({ ...p, airportTransferFeeUsd: val }))
                    }
                    ariaLabel="Airport transfer fee"
                  />
                </Field>
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="submit" disabled={!isSuperAdmin}>
                    {t.common.save}
                  </Button>
                  {settings && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setSettingsDraft({
                          brandName: settings.brandName,
                          checkInTime: settings.checkInTime,
                          checkOutTime: settings.checkOutTime,
                          contactEmail: settings.contactEmail,
                          contactPhone: settings.contactPhone,
                          airportTransferFeeUsd: settings.airportTransferFeeUsd,
                        });
                        notify(t.documents.reset, 'info');
                      }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t.documents.reset}</span>
                    </Button>
                  )}
                </div>
              </form>
            </SurfaceCard>
          )}
        </>
      )}

      <Modal
        open={Boolean(inspectedBooking)}
        onClose={() => setInspectedBooking(null)}
        title={`Reservation · ${inspectedBooking?.bookingRef ?? ''}`}
        subtitle={inspectedBooking?.guestEmail}
        maxWidthClass="max-w-lg"
      >
        {inspectedBooking && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
              <div>
                <span className="text-stone-500 block">Guest</span>
                <span className="font-semibold">{inspectedBooking.guestName}</span>
              </div>
              <div>
                <span className="text-stone-500 block">Phone</span>
                <span className="font-semibold">{inspectedBooking.guestPhone || '—'}</span>
              </div>
              <div>
                <span className="text-stone-500 block">Stay Window</span>
                <span className="font-semibold">
                  {inspectedBooking.checkIn} → {inspectedBooking.checkOut}
                </span>
              </div>
              <div>
                <span className="text-stone-500 block">Total</span>
                <span className="font-semibold text-amber-800 dark:text-amber-400">
                  ${inspectedBooking.totalPriceUsd}
                </span>
              </div>
            </div>

            {inspectedBooking.specialRequests && (
              <div className="p-3 rounded-lg bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 text-xs">
                <span className="text-stone-500 block mb-1">Special Requests</span>
                {inspectedBooking.specialRequests}
              </div>
            )}

            <Field label="Assign Physical Room Unit">
              <Dropdown<number>
                className="w-full"
                value={inspectedBooking.roomId ?? 0}
                onChange={(newRoomId) =>
                  handleBookingStatus(inspectedBooking.id, inspectedBooking.status, newRoomId)
                }
                options={rooms
                  .filter((r) => r.roomTypeId === inspectedBooking.roomTypeId)
                  .map((r) => ({
                    value: r.id,
                    label: `#${r.roomNumber} · Floor ${r.floor} (${r.status})`,
                  }))}
                ariaLabel="Assign physical room unit"
              />
            </Field>

            <Field label="Reservation Status">
              <Dropdown<BookingStatus>
                className="w-full"
                value={inspectedBooking.status}
                onChange={(st) => handleBookingStatus(inspectedBooking.id, st)}
                options={BOOKING_STATUS_OPTIONS}
                ariaLabel="Update reservation status"
              />
            </Field>

            <div className="pt-3 border-t border-stone-200 dark:border-zinc-800 flex flex-wrap justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadBookingFolioPdf(inspectedBooking, settings)}
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>{t.documents.downloadPdf}</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => triggerBookingReceiptPrint(inspectedBooking)}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t.documents.printReceipt}</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={deskModalOpen}
        onClose={() => setDeskModalOpen(false)}
        title="Create Front-Desk Booking"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreateDeskBooking} className="space-y-4">
          <Field label="Room Type">
            <Dropdown<number>
              className="w-full"
              size="sm"
              value={deskForm.roomTypeId}
              onChange={(val) => setDeskForm((p) => ({ ...p, roomTypeId: val }))}
              options={roomTypes.map((rt) => ({
                value: rt.id,
                label: pickLocalized(rt.name, locale),
                hint: `$${rt.basePriceUsd}`,
              }))}
              ariaLabel="Desk booking room type"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Check-in">
              <DatePicker
                size="sm"
                value={deskForm.checkIn}
                minDate={todayIso}
                rangeStart={deskForm.checkIn}
                rangeEnd={deskForm.checkOut}
                locale={locale}
                onChange={(nextIn) =>
                  setDeskForm((p) => ({
                    ...p,
                    checkIn: nextIn,
                    checkOut: p.checkOut <= nextIn ? addDays(nextIn, 1) : p.checkOut,
                  }))
                }
                ariaLabel="Desk check-in"
              />
            </Field>
            <Field label="Check-out">
              <DatePicker
                size="sm"
                align="end"
                value={deskForm.checkOut}
                minDate={addDays(deskForm.checkIn, 1)}
                rangeStart={deskForm.checkIn}
                rangeEnd={deskForm.checkOut}
                locale={locale}
                onChange={(val) => setDeskForm((p) => ({ ...p, checkOut: val }))}
                ariaLabel="Desk check-out"
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Guest Name">
              <Input
                type="text"
                required
                value={deskForm.guestName}
                onChange={(e) => setDeskForm((p) => ({ ...p, guestName: e.target.value }))}
              />
            </Field>
            <Field label="Guests">
              <NumberStepper
                size="sm"
                className="w-full"
                min={1}
                max={4}
                value={deskForm.guestsCount}
                onChange={(val) => setDeskForm((p) => ({ ...p, guestsCount: val }))}
                ariaLabel="Desk guests count"
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Guest Email">
              <Input
                type="email"
                required
                value={deskForm.guestEmail}
                onChange={(e) => setDeskForm((p) => ({ ...p, guestEmail: e.target.value }))}
              />
            </Field>
            <Field label="Phone">
              <Input
                type="tel"
                value={deskForm.guestPhone}
                onChange={(e) => setDeskForm((p) => ({ ...p, guestPhone: e.target.value }))}
              />
            </Field>
          </div>
          <Textarea
            rows={2}
            placeholder="Notes / Passport verification / Special requests"
            value={deskForm.specialRequests}
            onChange={(e) => setDeskForm((p) => ({ ...p, specialRequests: e.target.value }))}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeskModalOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit">Confirm Desk Booking</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(inspectedRoom)}
        onClose={() => setInspectedRoom(null)}
        title={`Unit #${inspectedRoom?.roomNumber ?? ''}`}
        subtitle={`Floor ${inspectedRoom?.floor ?? ''}`}
        maxWidthClass="max-w-md"
      >
        {inspectedRoom && (
          <div className="space-y-4">
            <Field label="Housekeeping & Maintenance Notes">
              <Textarea
                rows={3}
                value={roomNoteDraft}
                onChange={(e) => setRoomNoteDraft(e.target.value)}
                placeholder="AC filter service, minibar restock, linen check..."
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setInspectedRoom(null)}>
                {t.common.cancel}
              </Button>
              <Button
                onClick={async () => {
                  await handleRoomStatus(inspectedRoom.id, inspectedRoom.status, roomNoteDraft);
                  setInspectedRoom(null);
                }}
              >
                {t.common.save}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={deleteRateId !== null}
        onClose={() => setDeleteRateId(null)}
        onConfirm={() => {
          if (deleteRateId !== null) handleDeleteSeasonalRate(deleteRateId);
        }}
        title="Remove Seasonal Rate"
        description="Delete this seasonal rate override? Room pricing will revert to its base nightly rate."
        confirmLabel="Remove"
        cancelLabel={t.common.cancel}
      />
    </PortalShell>
  );
}
