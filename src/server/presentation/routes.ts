import { Router, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { requireAuth, requireRole, type AuthRequest } from '../../middleware/auth.ts';
import { HotelService } from '../application/HotelService.ts';
import { DrizzleHotelRepository } from '../infrastructure/DrizzleHotelRepository.ts';

const repo = new DrizzleHotelRepository();
const hotelService = new HotelService(repo);

const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please wait a moment.' },
});

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const createBookingSchema = z.object({
  roomTypeId: z.number().int().positive(),
  checkIn: z.string().regex(dateRegex),
  checkOut: z.string().regex(dateRegex),
  guestsCount: z.number().int().min(1).max(6),
  guestName: z.string().trim().min(2).max(120),
  guestEmail: z.string().trim().email(),
  guestPhone: z.string().trim().max(40).default(''),
  specialRequests: z.string().trim().max(600).default(''),
  couponCode: z.string().trim().max(40).optional(),
  paymentProvider: z.string().trim().max(40).default('PAYMOB_CARD'),
  airportTransfer: z.boolean().optional(),
  arrivalTime: z.string().trim().max(30).optional(),
});

const modifyBookingSchema = z.object({
  checkIn: z.string().regex(dateRegex),
  checkOut: z.string().regex(dateRegex),
  guestsCount: z.number().int().min(1).max(6),
  guestPhone: z.string().trim().max(40).optional(),
  specialRequests: z.string().trim().max(600).optional(),
});

const contactSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().max(40).default(''),
  subject: z.string().trim().min(2).max(160),
  message: z.string().trim().min(5).max(2000),
});

const reviewSchema = z.object({
  bookingId: z.number().int().positive().optional(),
  authorName: z.string().trim().min(2).max(100),
  country: z.string().trim().min(2).max(6).default('EG'),
  rating: z.number().int().min(1).max(10),
  cleanlinessScore: z.number().int().min(1).max(10).default(10),
  locationScore: z.number().int().min(1).max(10).default(10),
  staffScore: z.number().int().min(1).max(10).default(10),
  breakfastScore: z.number().int().min(1).max(10).default(9),
  comment: z.string().trim().min(6).max(1200),
});

const localizedSchema = z.object({
  ar: z.string().min(1),
  en: z.string().min(1),
  fr: z.string().min(1),
  de: z.string().min(1),
  it: z.string().min(1),
  es: z.string().min(1),
  el: z.string().min(1),
});

function handleRouteError(res: Response, error: unknown, fallbackMessage: string) {
  const message = error instanceof Error ? error.message : fallbackMessage;
  const statusCode =
    message.includes('not found')
      ? 404
      : message.includes('date') ||
          message.includes('capacity') ||
          message.includes('available') ||
          message.includes('modified') ||
          message.includes('Invalid')
        ? 400
        : 500;
  res.status(statusCode).json({ error: message });
}

export const apiRouter = Router();

// Public Endpoints
apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'midtown-suites-cairo-api' });
});

apiRouter.get('/bootstrap', async (req, res) => {
  try {
    const checkIn =
      typeof req.query.checkIn === 'string' && dateRegex.test(req.query.checkIn)
        ? req.query.checkIn
        : undefined;
    const checkOut =
      typeof req.query.checkOut === 'string' && dateRegex.test(req.query.checkOut)
        ? req.query.checkOut
        : undefined;
    const guests =
      typeof req.query.guests === 'string' ? Number.parseInt(req.query.guests, 10) : undefined;
    const data = await hotelService.getPublicBootstrap(
      checkIn,
      checkOut,
      Number.isNaN(guests) ? undefined : guests,
    );
    res.json(data);
  } catch (error) {
    handleRouteError(res, error, 'Failed to load hotel catalog');
  }
});

apiRouter.get('/rooms', async (req, res) => {
  try {
    const checkIn =
      typeof req.query.checkIn === 'string' && dateRegex.test(req.query.checkIn)
        ? req.query.checkIn
        : undefined;
    const checkOut =
      typeof req.query.checkOut === 'string' && dateRegex.test(req.query.checkOut)
        ? req.query.checkOut
        : undefined;
    const guests =
      typeof req.query.guests === 'string' ? Number.parseInt(req.query.guests, 10) : undefined;
    const rooms = await hotelService.getRoomTypes(
      checkIn,
      checkOut,
      Number.isNaN(guests) ? undefined : guests,
    );
    res.json({ rooms });
  } catch (error) {
    handleRouteError(res, error, 'Failed to fetch room types');
  }
});

apiRouter.post('/coupons/validate', writeLimiter, async (req, res) => {
  try {
    const schema = z.object({ code: z.string().min(1).max(40), subtotalUsd: z.number().nonnegative() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid coupon check payload' });
      return;
    }
    const result = await hotelService.validateCoupon(parsed.data.code, parsed.data.subtotalUsd);
    res.json(result);
  } catch (error) {
    handleRouteError(res, error, 'Coupon check failed');
  }
});

apiRouter.post('/bookings/lookup', writeLimiter, async (req, res) => {
  try {
    const schema = z.object({
      bookingRef: z.string().trim().min(4).max(40),
      email: z.string().trim().email(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid booking reference and email address' });
      return;
    }
    const booking = await hotelService.lookupPublicBooking(
      parsed.data.bookingRef,
      parsed.data.email,
    );
    if (!booking) {
      res.status(404).json({ error: 'No reservation matched that reference and email' });
      return;
    }
    res.json({ booking });
  } catch (error) {
    handleRouteError(res, error, 'Reservation lookup failed');
  }
});

apiRouter.post('/contact', writeLimiter, async (req, res) => {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please verify all inquiry fields' });
      return;
    }
    await hotelService.submitContactInquiry(parsed.data);
    res.status(201).json({ ok: true });
  } catch (error) {
    handleRouteError(res, error, 'Failed to submit inquiry');
  }
});

// Authenticated User Session Endpoint
apiRouter.get('/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.dbUser });
});

// Bookings (Authenticated Guest / Staff / Admin)
apiRouter.post('/bookings', requireAuth, writeLimiter, async (req: AuthRequest, res) => {
  try {
    const parsed = createBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid booking details', details: parsed.error.flatten() });
      return;
    }
    const booking = await hotelService.createBooking({
      ...parsed.data,
      userId: req.dbUser!.id,
    });
    res.status(201).json({ booking });
  } catch (error) {
    handleRouteError(res, error, 'Booking creation failed');
  }
});

// Guest Portal Endpoints
apiRouter.get('/guest/bookings', requireAuth, async (req: AuthRequest, res) => {
  try {
    const list = await hotelService.getGuestBookings(req.dbUser!.id);
    res.json({ bookings: list });
  } catch (error) {
    handleRouteError(res, error, 'Failed to load guest bookings');
  }
});

apiRouter.post('/guest/bookings/:id/cancel', requireAuth, async (req: AuthRequest, res) => {
  try {
    const bookingId = Number.parseInt(String(req.params.id), 10);
    if (Number.isNaN(bookingId)) {
      res.status(400).json({ error: 'Invalid booking id' });
      return;
    }
    const booking = await hotelService.cancelGuestBooking(req.dbUser!.id, bookingId);
    res.json({ booking });
  } catch (error) {
    handleRouteError(res, error, 'Failed to cancel booking');
  }
});

apiRouter.patch('/guest/bookings/:id/requests', requireAuth, async (req: AuthRequest, res) => {
  try {
    const bookingId = Number.parseInt(String(req.params.id), 10);
    const parsed = z.object({ specialRequests: z.string().trim().max(600) }).safeParse(req.body);
    if (Number.isNaN(bookingId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid request payload' });
      return;
    }
    const booking = await hotelService.updateGuestBookingRequests(
      req.dbUser!.id,
      bookingId,
      parsed.data.specialRequests,
    );
    res.json({ booking });
  } catch (error) {
    handleRouteError(res, error, 'Failed to update special requests');
  }
});

apiRouter.patch('/guest/bookings/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const bookingId = Number.parseInt(String(req.params.id), 10);
    const parsed = modifyBookingSchema.safeParse(req.body);
    if (Number.isNaN(bookingId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid booking modification payload' });
      return;
    }
    const booking = await hotelService.modifyGuestBooking(req.dbUser!.id, bookingId, parsed.data);
    res.json({ booking });
  } catch (error) {
    handleRouteError(res, error, 'Failed to modify booking');
  }
});

apiRouter.get('/guest/reviews', requireAuth, async (req: AuthRequest, res) => {
  try {
    const list = await hotelService.getGuestReviews(req.dbUser!.id);
    res.json({ reviews: list });
  } catch (error) {
    handleRouteError(res, error, 'Failed to load guest reviews');
  }
});

apiRouter.post('/guest/reviews', requireAuth, writeLimiter, async (req: AuthRequest, res) => {
  try {
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all review fields' });
      return;
    }
    const review = await hotelService.submitGuestReview({
      ...parsed.data,
      userId: req.dbUser!.id,
    });
    res.status(201).json({ review });
  } catch (error) {
    handleRouteError(res, error, 'Failed to submit review');
  }
});

apiRouter.patch('/guest/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        fullName: z.string().trim().min(1).max(120).optional(),
        phone: z.string().trim().max(40).optional(),
        preferredLocale: z.enum(['ar', 'en', 'fr', 'de', 'it', 'es', 'el']).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile update' });
      return;
    }
    const user = await hotelService.updateGuestProfile(req.dbUser!.id, parsed.data);
    res.json({ user });
  } catch (error) {
    handleRouteError(res, error, 'Failed to update profile');
  }
});

apiRouter.delete('/guest/account', requireAuth, async (req: AuthRequest, res) => {
  try {
    await hotelService.deleteGuestAccount(req.dbUser!.id);
    res.json({ ok: true });
  } catch (error) {
    handleRouteError(res, error, 'Failed to delete account');
  }
});

// Admin Dashboard Endpoints (RBAC Guarded)
const staffRoles = requireRole('STAFF', 'MANAGER', 'SUPER_ADMIN');
const managerRoles = requireRole('MANAGER', 'SUPER_ADMIN');
const superAdminOnly = requireRole('SUPER_ADMIN');

apiRouter.get('/admin/overview', requireAuth, staffRoles, async (_req, res) => {
  try {
    const overview = await hotelService.getAdminOverview();
    res.json({ overview });
  } catch (error) {
    handleRouteError(res, error, 'Failed to load admin overview');
  }
});

apiRouter.get('/admin/bookings', requireAuth, staffRoles, async (_req, res) => {
  try {
    const list = await hotelService.getAllBookings();
    res.json({ bookings: list });
  } catch (error) {
    handleRouteError(res, error, 'Failed to load bookings');
  }
});

apiRouter.post('/admin/bookings', requireAuth, staffRoles, async (req: AuthRequest, res) => {
  try {
    const parsed = createBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid walk-in booking details' });
      return;
    }
    const booking = await hotelService.createAdminBooking(req.dbUser!, parsed.data);
    res.status(201).json({ booking });
  } catch (error) {
    handleRouteError(res, error, 'Failed to create front-desk booking');
  }
});

apiRouter.patch('/admin/bookings/:id/status', requireAuth, staffRoles, async (req: AuthRequest, res) => {
  try {
    const bookingId = Number.parseInt(String(req.params.id), 10);
    const parsed = z
      .object({
        status: z.enum(['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED']),
        roomId: z.number().int().positive().nullable().optional(),
      })
      .safeParse(req.body);
    if (Number.isNaN(bookingId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid status payload' });
      return;
    }
    const booking = await hotelService.updateBookingStatus(
      req.dbUser!,
      bookingId,
      parsed.data.status,
      parsed.data.roomId,
    );
    res.json({ booking });
  } catch (error) {
    handleRouteError(res, error, 'Failed to update booking');
  }
});

apiRouter.get('/admin/rooms', requireAuth, staffRoles, async (_req, res) => {
  try {
    const [units, types, seasonalRates, coupons] = await Promise.all([
      hotelService.getAllRooms(),
      hotelService.getRoomTypes(),
      hotelService.getSeasonalRates(),
      hotelService.getCoupons(),
    ]);
    res.json({ rooms: units, roomTypes: types, seasonalRates, coupons });
  } catch (error) {
    handleRouteError(res, error, 'Failed to load rooms inventory');
  }
});

apiRouter.patch('/admin/rooms/:id/status', requireAuth, staffRoles, async (req: AuthRequest, res) => {
  try {
    const roomId = Number.parseInt(String(req.params.id), 10);
    const parsed = z
      .object({
        status: z.enum(['AVAILABLE', 'MAINTENANCE', 'OUT_OF_SERVICE']),
        notes: z.string().max(300).optional(),
      })
      .safeParse(req.body);
    if (Number.isNaN(roomId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid room status payload' });
      return;
    }
    const room = await hotelService.updateRoomStatus(
      req.dbUser!,
      roomId,
      parsed.data.status,
      parsed.data.notes,
    );
    res.json({ room });
  } catch (error) {
    handleRouteError(res, error, 'Failed to update room unit');
  }
});

apiRouter.patch('/admin/room-types/:id/price', requireAuth, managerRoles, async (req: AuthRequest, res) => {
  try {
    const roomTypeId = Number.parseInt(String(req.params.id), 10);
    const parsed = z.object({ basePriceUsd: z.number().positive().max(10000) }).safeParse(req.body);
    if (Number.isNaN(roomTypeId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid price value' });
      return;
    }
    const roomType = await hotelService.updateRoomTypePrice(
      req.dbUser!,
      roomTypeId,
      parsed.data.basePriceUsd,
    );
    res.json({ roomType });
  } catch (error) {
    handleRouteError(res, error, 'Failed to update room price');
  }
});

apiRouter.post('/admin/seasonal-rates', requireAuth, managerRoles, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        roomTypeId: z.number().int().positive(),
        title: z.string().trim().min(2).max(120),
        startDate: z.string().regex(dateRegex),
        endDate: z.string().regex(dateRegex),
        priceOverrideUsd: z.number().positive().max(10000),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid seasonal rate payload' });
      return;
    }
    const rate = await hotelService.createSeasonalRate(req.dbUser!, parsed.data);
    res.status(201).json({ seasonalRate: rate });
  } catch (error) {
    handleRouteError(res, error, 'Failed to create seasonal rate');
  }
});

apiRouter.delete('/admin/seasonal-rates/:id', requireAuth, managerRoles, async (req: AuthRequest, res) => {
  try {
    const rateId = Number.parseInt(String(req.params.id), 10);
    if (Number.isNaN(rateId)) {
      res.status(400).json({ error: 'Invalid rate id' });
      return;
    }
    await hotelService.deleteSeasonalRate(req.dbUser!, rateId);
    res.json({ ok: true });
  } catch (error) {
    handleRouteError(res, error, 'Failed to delete seasonal rate');
  }
});

apiRouter.post('/admin/coupons', requireAuth, managerRoles, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        code: z.string().trim().min(2).max(32),
        discountType: z.enum(['PERCENTAGE', 'FIXED']),
        value: z.number().positive().max(5000),
        validFrom: z.string().regex(dateRegex),
        validTo: z.string().regex(dateRegex),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid coupon details' });
      return;
    }
    const coupon = await hotelService.createCoupon(req.dbUser!, parsed.data);
    res.status(201).json({ coupon });
  } catch (error) {
    handleRouteError(res, error, 'Failed to create coupon');
  }
});

apiRouter.patch('/admin/coupons/:id', requireAuth, managerRoles, async (req: AuthRequest, res) => {
  try {
    const couponId = Number.parseInt(String(req.params.id), 10);
    const parsed = z.object({ isActive: z.boolean() }).safeParse(req.body);
    if (Number.isNaN(couponId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid coupon toggle' });
      return;
    }
    const coupon = await hotelService.toggleCoupon(req.dbUser!, couponId, parsed.data.isActive);
    res.json({ coupon });
  } catch (error) {
    handleRouteError(res, error, 'Failed to update coupon');
  }
});

apiRouter.delete('/admin/coupons/:id', requireAuth, managerRoles, async (req: AuthRequest, res) => {
  try {
    const couponId = Number.parseInt(String(req.params.id), 10);
    if (Number.isNaN(couponId)) {
      res.status(400).json({ error: 'Invalid coupon id' });
      return;
    }
    await hotelService.deleteCoupon(req.dbUser!, couponId);
    res.json({ ok: true });
  } catch (error) {
    handleRouteError(res, error, 'Failed to delete coupon');
  }
});

apiRouter.get('/admin/inquiries', requireAuth, staffRoles, async (_req, res) => {
  try {
    const inquiries = await hotelService.getContactInquiries();
    res.json({ inquiries });
  } catch (error) {
    handleRouteError(res, error, 'Failed to load inquiries');
  }
});

apiRouter.patch('/admin/inquiries/:id', requireAuth, staffRoles, async (req: AuthRequest, res) => {
  try {
    const inquiryId = Number.parseInt(String(req.params.id), 10);
    const parsed = z.object({ status: z.enum(['NEW', 'IN_PROGRESS', 'RESOLVED']) }).safeParse(req.body);
    if (Number.isNaN(inquiryId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid inquiry status' });
      return;
    }
    const inquiry = await hotelService.updateContactInquiryStatus(
      req.dbUser!,
      inquiryId,
      parsed.data.status,
    );
    res.json({ inquiry });
  } catch (error) {
    handleRouteError(res, error, 'Failed to update inquiry');
  }
});

apiRouter.get('/admin/reviews', requireAuth, staffRoles, async (_req, res) => {
  try {
    const list = await hotelService.getAllReviews();
    res.json({ reviews: list });
  } catch (error) {
    handleRouteError(res, error, 'Failed to load reviews');
  }
});

apiRouter.patch('/admin/reviews/:id', requireAuth, staffRoles, async (req: AuthRequest, res) => {
  try {
    const reviewId = Number.parseInt(String(req.params.id), 10);
    const parsed = z.object({ status: z.enum(['PENDING', 'APPROVED', 'REJECTED']) }).safeParse(req.body);
    if (Number.isNaN(reviewId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid review status' });
      return;
    }
    const review = await hotelService.moderateReview(req.dbUser!, reviewId, parsed.data.status);
    res.json({ review });
  } catch (error) {
    handleRouteError(res, error, 'Failed to moderate review');
  }
});

apiRouter.put('/admin/content/:slug', requireAuth, managerRoles, async (req: AuthRequest, res) => {
  try {
    const slug = String(req.params.slug);
    const parsed = z.object({ title: localizedSchema, body: localizedSchema }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid multilingual content payload' });
      return;
    }
    const page = await hotelService.updateContentPage(
      req.dbUser!,
      slug,
      parsed.data.title,
      parsed.data.body,
    );
    res.json({ contentPage: page });
  } catch (error) {
    handleRouteError(res, error, 'Failed to update content page');
  }
});

apiRouter.get('/admin/users', requireAuth, managerRoles, async (_req, res) => {
  try {
    const list = await hotelService.getAllUsers();
    res.json({ users: list });
  } catch (error) {
    handleRouteError(res, error, 'Failed to load users');
  }
});

apiRouter.patch('/admin/users/:id/role', requireAuth, superAdminOnly, async (req: AuthRequest, res) => {
  try {
    const targetId = Number.parseInt(String(req.params.id), 10);
    const parsed = z
      .object({ role: z.enum(['GUEST', 'STAFF', 'MANAGER', 'SUPER_ADMIN']) })
      .safeParse(req.body);
    if (Number.isNaN(targetId) || !parsed.success) {
      res.status(400).json({ error: 'Invalid role assignment' });
      return;
    }
    const user = await hotelService.updateUserRole(req.dbUser!, targetId, parsed.data.role);
    res.json({ user });
  } catch (error) {
    handleRouteError(res, error, 'Failed to update user role');
  }
});

apiRouter.get('/admin/audit-logs', requireAuth, managerRoles, async (_req, res) => {
  try {
    const logs = await hotelService.getAuditLogs();
    res.json({ logs });
  } catch (error) {
    handleRouteError(res, error, 'Failed to load audit logs');
  }
});

apiRouter.put('/admin/settings', requireAuth, superAdminOnly, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        brandName: z.string().trim().min(2).max(120).optional(),
        checkInTime: z.string().trim().max(20).optional(),
        checkOutTime: z.string().trim().max(20).optional(),
        contactEmail: z.string().trim().email().optional(),
        contactPhone: z.string().trim().max(40).optional(),
        airportTransferFeeUsd: z.number().nonnegative().max(500).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid settings update' });
      return;
    }
    const settings = await hotelService.updateSettings(req.dbUser!, parsed.data);
    res.json({ settings });
  } catch (error) {
    handleRouteError(res, error, 'Failed to update hotel settings');
  }
});
