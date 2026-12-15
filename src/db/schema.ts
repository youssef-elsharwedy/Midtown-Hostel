import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export type LocalizedText = {
  ar: string;
  en: string;
  fr: string;
  de: string;
  it: string;
  es: string;
  el: string;
};

export const userRoleEnum = pgEnum('user_role', [
  'GUEST',
  'STAFF',
  'MANAGER',
  'SUPER_ADMIN',
]);

export const roomStatusEnum = pgEnum('room_status', [
  'AVAILABLE',
  'MAINTENANCE',
  'OUT_OF_SERVICE',
]);

export const bookingStatusEnum = pgEnum('booking_status', [
  'PENDING',
  'CONFIRMED',
  'CANCELLED',
  'COMPLETED',
]);

export const paymentStatusEnum = pgEnum('payment_status', [
  'PENDING',
  'PAID',
  'REFUNDED',
  'FAILED',
]);

export const reviewStatusEnum = pgEnum('review_status', [
  'PENDING',
  'APPROVED',
  'REJECTED',
]);

export const discountTypeEnum = pgEnum('discount_type', [
  'PERCENTAGE',
  'FIXED',
]);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull().default(''),
  phone: text('phone').notNull().default(''),
  role: userRoleEnum('role').notNull().default('GUEST'),
  preferredLocale: text('preferred_locale').notNull().default('ar'),
  twoFactorEnabled: boolean('two_factor_enabled').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const roomTypes = pgTable('room_types', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: jsonb('name').$type<LocalizedText>().notNull(),
  description: jsonb('description').$type<LocalizedText>().notNull(),
  sizeM2: integer('size_m2').notNull(),
  capacity: integer('capacity').notNull(),
  bedConfig: jsonb('bed_config').$type<LocalizedText>().notNull(),
  viewType: text('view_type').notNull().default('city'),
  hasBalcony: boolean('has_balcony').notNull().default(false),
  basePriceUsd: numeric('base_price_usd', { precision: 10, scale: 2 }).notNull(),
  imageUrl: text('image_url').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const rooms = pgTable('rooms', {
  id: serial('id').primaryKey(),
  roomNumber: text('room_number').notNull().unique(),
  floor: integer('floor').notNull(),
  roomTypeId: integer('room_type_id')
    .references(() => roomTypes.id, { onDelete: 'cascade' })
    .notNull(),
  status: roomStatusEnum('status').notNull().default('AVAILABLE'),
  notes: text('notes').notNull().default(''),
});

export const seasonalRates = pgTable('seasonal_rates', {
  id: serial('id').primaryKey(),
  roomTypeId: integer('room_type_id')
    .references(() => roomTypes.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  startDate: text('start_date').notNull(), // YYYY-MM-DD
  endDate: text('end_date').notNull(), // YYYY-MM-DD
  priceOverrideUsd: numeric('price_override_usd', { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const amenities = pgTable('amenities', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  icon: text('icon').notNull(),
  name: jsonb('name').$type<LocalizedText>().notNull(),
  isHighlight: boolean('is_highlight').notNull().default(true),
});

export const roomTypeAmenities = pgTable(
  'room_type_amenities',
  {
    roomTypeId: integer('room_type_id')
      .references(() => roomTypes.id, { onDelete: 'cascade' })
      .notNull(),
    amenityId: integer('amenity_id')
      .references(() => amenities.id, { onDelete: 'cascade' })
      .notNull(),
  },
  (t) => [primaryKey({ columns: [t.roomTypeId, t.amenityId] })],
);

export const coupons = pgTable('coupons', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  discountType: discountTypeEnum('discount_type').notNull().default('PERCENTAGE'),
  value: numeric('value', { precision: 10, scale: 2 }).notNull(),
  validFrom: text('valid_from').notNull(),
  validTo: text('valid_to').notNull(),
  isActive: boolean('is_active').notNull().default(true),
});

export const bookings = pgTable('bookings', {
  id: serial('id').primaryKey(),
  bookingRef: text('booking_ref').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  roomTypeId: integer('room_type_id')
    .references(() => roomTypes.id, { onDelete: 'restrict' })
    .notNull(),
  roomId: integer('room_id').references(() => rooms.id, { onDelete: 'set null' }),
  checkIn: text('check_in').notNull(), // YYYY-MM-DD
  checkOut: text('check_out').notNull(), // YYYY-MM-DD
  guestsCount: integer('guests_count').notNull(),
  guestName: text('guest_name').notNull(),
  guestEmail: text('guest_email').notNull(),
  guestPhone: text('guest_phone').notNull().default(''),
  specialRequests: text('special_requests').notNull().default(''),
  couponCode: text('coupon_code'),
  discountUsd: numeric('discount_usd', { precision: 10, scale: 2 }).notNull().default('0'),
  totalPriceUsd: numeric('total_price_usd', { precision: 10, scale: 2 }).notNull(),
  status: bookingStatusEnum('status').notNull().default('PENDING'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id')
    .references(() => bookings.id, { onDelete: 'cascade' })
    .notNull(),
  provider: text('provider').notNull().default('PAYMOB_CARD'),
  amountUsd: numeric('amount_usd', { precision: 10, scale: 2 }).notNull(),
  status: paymentStatusEnum('status').notNull().default('PAID'),
  transactionRef: text('transaction_ref').notNull(),
  paidAt: timestamp('paid_at').defaultNow().notNull(),
});

export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  bookingId: integer('booking_id').references(() => bookings.id, { onDelete: 'set null' }),
  authorName: text('author_name').notNull(),
  country: text('country').notNull().default('EG'),
  rating: integer('rating').notNull(),
  cleanlinessScore: integer('cleanliness_score').notNull().default(10),
  locationScore: integer('location_score').notNull().default(10),
  staffScore: integer('staff_score').notNull().default(10),
  breakfastScore: integer('breakfast_score').notNull().default(9),
  comment: text('comment').notNull(),
  status: reviewStatusEnum('status').notNull().default('PENDING'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mediaAssets = pgTable('media_assets', {
  id: serial('id').primaryKey(),
  url: text('url').notNull(),
  category: text('category').notNull().default('property'),
  altText: jsonb('alt_text').$type<LocalizedText>().notNull(),
  roomTypeId: integer('room_type_id').references(() => roomTypes.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contentPages = pgTable('content_pages', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: jsonb('title').$type<LocalizedText>().notNull(),
  body: jsonb('body').$type<LocalizedText>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const contactInquiries = pgTable('contact_inquiries', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull().default(''),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('NEW'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  actorEmail: text('actor_email').notNull(),
  action: text('action').notNull(),
  entity: text('entity').notNull(),
  entityId: text('entity_id').notNull().default(''),
  details: text('details').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const hotelSettings = pgTable('hotel_settings', {
  id: serial('id').primaryKey(),
  brandName: text('brand_name').notNull().default('Midtown Suites Cairo'),
  checkInTime: text('check_in_time').notNull().default('15:00'),
  checkOutTime: text('check_out_time').notNull().default('11:00'),
  address: jsonb('address').$type<LocalizedText>().notNull(),
  contactEmail: text('contact_email').notNull().default('concierge@midtownsuites.example'),
  contactPhone: text('contact_phone').notNull().default('+20 2 2395 0100'),
  airportTransferFeeUsd: numeric('airport_transfer_fee_usd', { precision: 10, scale: 2 })
    .notNull()
    .default('35.00'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  bookings: many(bookings),
  reviews: many(reviews),
}));

export const roomTypesRelations = relations(roomTypes, ({ many }) => ({
  rooms: many(rooms),
  seasonalRates: many(seasonalRates),
  bookings: many(bookings),
  roomTypeAmenities: many(roomTypeAmenities),
}));

export const roomsRelations = relations(rooms, ({ one }) => ({
  roomType: one(roomTypes, {
    fields: [rooms.roomTypeId],
    references: [roomTypes.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  user: one(users, { fields: [bookings.userId], references: [users.id] }),
  roomType: one(roomTypes, { fields: [bookings.roomTypeId], references: [roomTypes.id] }),
  room: one(rooms, { fields: [bookings.roomId], references: [rooms.id] }),
  payments: many(payments),
}));
