import type {
  AdminOverviewDTO,
  AmenityDTO,
  AuditLogDTO,
  BookingDTO,
  BookingStatus,
  ContactInquiryDTO,
  ContentPageDTO,
  CouponDTO,
  DiscountType,
  HotelSettingsDTO,
  InquiryStatus,
  LocalizedText,
  MediaAssetDTO,
  PublicBookingLookupDTO,
  ReviewDTO,
  ReviewStatus,
  RoomStatus,
  RoomTypeDTO,
  RoomUnitDTO,
  SeasonalRateDTO,
  UserProfileDTO,
  UserRole,
} from '../../types/hotel.ts';

export function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00Z`).getTime();
  const end = new Date(`${checkOut}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return 0;
  }
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

export function datesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export interface CreateBookingInput {
  userId: number;
  roomTypeId: number;
  checkIn: string;
  checkOut: string;
  guestsCount: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests: string;
  couponCode?: string;
  paymentProvider: string;
  airportTransfer?: boolean;
  arrivalTime?: string;
}

export interface ModifyBookingInput {
  checkIn: string;
  checkOut: string;
  guestsCount: number;
  guestPhone?: string;
  specialRequests?: string;
}

export interface CreateReviewInput {
  userId: number;
  bookingId?: number;
  authorName: string;
  country: string;
  rating: number;
  cleanlinessScore: number;
  locationScore: number;
  staffScore: number;
  breakfastScore: number;
  comment: string;
}

export interface IHotelRepository {
  ensureSeeded(): Promise<void>;
  getSettings(): Promise<HotelSettingsDTO>;
  updateSettings(data: Partial<HotelSettingsDTO>): Promise<HotelSettingsDTO>;
  getAmenities(): Promise<AmenityDTO[]>;
  getRoomTypes(checkIn?: string, checkOut?: string, guests?: number): Promise<RoomTypeDTO[]>;
  getRoomTypeBySlug(slug: string, checkIn?: string, checkOut?: string): Promise<RoomTypeDTO | null>;
  getMediaAssets(): Promise<MediaAssetDTO[]>;
  getContentPages(): Promise<ContentPageDTO[]>;
  updateContentPage(slug: string, title: LocalizedText, body: LocalizedText): Promise<ContentPageDTO>;
  getApprovedReviews(): Promise<ReviewDTO[]>;
  createContactInquiry(data: {
    fullName: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
  }): Promise<void>;
  validateCoupon(
    code: string,
    subtotalUsd: number,
  ): Promise<{ valid: boolean; discountUsd: number; message: string }>;
  lookupPublicBooking(bookingRef: string, email: string): Promise<PublicBookingLookupDTO | null>;
  createBookingWithPayment(input: CreateBookingInput): Promise<BookingDTO>;
  getBookingsForUser(userId: number): Promise<BookingDTO[]>;
  cancelUserBooking(userId: number, bookingId: number): Promise<BookingDTO>;
  updateUserBookingRequests(
    userId: number,
    bookingId: number,
    specialRequests: string,
  ): Promise<BookingDTO>;
  modifyUserBooking(
    userId: number,
    bookingId: number,
    input: ModifyBookingInput,
  ): Promise<BookingDTO>;
  createReview(input: CreateReviewInput): Promise<ReviewDTO>;
  getUserReviews(userId: number): Promise<ReviewDTO[]>;
  updateUserProfile(
    userId: number,
    data: { fullName?: string; phone?: string; preferredLocale?: string },
  ): Promise<UserProfileDTO>;
  deleteUserAccount(userId: number): Promise<void>;

  // Admin Operations
  getAdminOverview(): Promise<AdminOverviewDTO>;
  getAllBookings(): Promise<BookingDTO[]>;
  updateBookingStatus(
    bookingId: number,
    status: BookingStatus,
    roomId?: number | null,
  ): Promise<BookingDTO>;
  getAllRooms(): Promise<RoomUnitDTO[]>;
  updateRoomStatus(roomId: number, status: RoomStatus, notes?: string): Promise<RoomUnitDTO>;
  updateRoomTypePrice(roomTypeId: number, basePriceUsd: number): Promise<RoomTypeDTO>;
  getSeasonalRates(): Promise<SeasonalRateDTO[]>;
  createSeasonalRate(data: {
    roomTypeId: number;
    title: string;
    startDate: string;
    endDate: string;
    priceOverrideUsd: number;
  }): Promise<SeasonalRateDTO>;
  deleteSeasonalRate(rateId: number): Promise<void>;
  getCoupons(): Promise<CouponDTO[]>;
  createCoupon(data: {
    code: string;
    discountType: DiscountType;
    value: number;
    validFrom: string;
    validTo: string;
  }): Promise<CouponDTO>;
  toggleCoupon(couponId: number, isActive: boolean): Promise<CouponDTO>;
  deleteCoupon(couponId: number): Promise<void>;
  getContactInquiries(): Promise<ContactInquiryDTO[]>;
  updateContactInquiryStatus(inquiryId: number, status: InquiryStatus): Promise<ContactInquiryDTO>;
  getAllReviews(): Promise<ReviewDTO[]>;
  moderateReview(reviewId: number, status: ReviewStatus): Promise<ReviewDTO>;
  getAllUsers(): Promise<UserProfileDTO[]>;
  updateUserRole(targetUserId: number, role: UserRole): Promise<UserProfileDTO>;
  getAuditLogs(): Promise<AuditLogDTO[]>;
  logAudit(entry: {
    userId: number;
    actorEmail: string;
    action: string;
    entity: string;
    entityId?: string;
    details?: string;
  }): Promise<void>;
}
