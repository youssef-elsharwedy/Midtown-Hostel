import type {
  BookingStatus,
  DiscountType,
  HotelSettingsDTO,
  InquiryStatus,
  LocalizedText,
  ReviewStatus,
  RoomStatus,
  UserRole,
} from '../../types/hotel.ts';
import type {
  CreateBookingInput,
  CreateReviewInput,
  IHotelRepository,
  ModifyBookingInput,
} from '../domain/interfaces.ts';

export class HotelService {
  constructor(private readonly repo: IHotelRepository) {}

  async getPublicBootstrap(checkIn?: string, checkOut?: string, guests?: number) {
    const [settings, amenities, roomTypes, reviews, contentPages, mediaAssets] = await Promise.all([
      this.repo.getSettings(),
      this.repo.getAmenities(),
      this.repo.getRoomTypes(checkIn, checkOut, guests),
      this.repo.getApprovedReviews(),
      this.repo.getContentPages(),
      this.repo.getMediaAssets(),
    ]);

    return {
      settings,
      amenities,
      roomTypes,
      reviews,
      contentPages,
      mediaAssets,
    };
  }

  getRoomTypes(checkIn?: string, checkOut?: string, guests?: number) {
    return this.repo.getRoomTypes(checkIn, checkOut, guests);
  }

  getRoomTypeBySlug(slug: string, checkIn?: string, checkOut?: string) {
    return this.repo.getRoomTypeBySlug(slug, checkIn, checkOut);
  }

  validateCoupon(code: string, subtotalUsd: number) {
    return this.repo.validateCoupon(code, subtotalUsd);
  }

  lookupPublicBooking(bookingRef: string, email: string) {
    return this.repo.lookupPublicBooking(bookingRef, email);
  }

  submitContactInquiry(data: {
    fullName: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
  }) {
    return this.repo.createContactInquiry(data);
  }

  createBooking(input: CreateBookingInput) {
    return this.repo.createBookingWithPayment(input);
  }

  getGuestBookings(userId: number) {
    return this.repo.getBookingsForUser(userId);
  }

  cancelGuestBooking(userId: number, bookingId: number) {
    return this.repo.cancelUserBooking(userId, bookingId);
  }

  updateGuestBookingRequests(userId: number, bookingId: number, specialRequests: string) {
    return this.repo.updateUserBookingRequests(userId, bookingId, specialRequests);
  }

  modifyGuestBooking(userId: number, bookingId: number, input: ModifyBookingInput) {
    return this.repo.modifyUserBooking(userId, bookingId, input);
  }

  submitGuestReview(input: CreateReviewInput) {
    return this.repo.createReview(input);
  }

  getGuestReviews(userId: number) {
    return this.repo.getUserReviews(userId);
  }

  updateGuestProfile(
    userId: number,
    data: { fullName?: string; phone?: string; preferredLocale?: string },
  ) {
    return this.repo.updateUserProfile(userId, data);
  }

  deleteGuestAccount(userId: number) {
    return this.repo.deleteUserAccount(userId);
  }

  // Admin Operations with Audit Logging
  getAdminOverview() {
    return this.repo.getAdminOverview();
  }

  getAllBookings() {
    return this.repo.getAllBookings();
  }

  async createAdminBooking(
    actor: { id: number; email: string },
    input: Omit<CreateBookingInput, 'userId'>,
  ) {
    const created = await this.repo.createBookingWithPayment({
      ...input,
      userId: actor.id,
    });
    await this.repo.logAudit({
      userId: actor.id,
      actorEmail: actor.email,
      action: 'DESK_BOOKING_CREATED',
      entity: 'bookings',
      entityId: String(created.id),
      details: `${created.bookingRef} for ${input.guestName}`,
    });
    return created;
  }

  async updateBookingStatus(
    actor: { id: number; email: string },
    bookingId: number,
    status: BookingStatus,
    roomId?: number | null,
  ) {
    const updated = await this.repo.updateBookingStatus(bookingId, status, roomId);
    await this.repo.logAudit({
      userId: actor.id,
      actorEmail: actor.email,
      action: `BOOKING_STATUS_${status}`,
      entity: 'bookings',
      entityId: String(bookingId),
      details: `Updated status to ${status}${roomId ? ` · Room #${updated.roomNumber ?? roomId}` : ''}`,
    });
    return updated;
  }

  getAllRooms() {
    return this.repo.getAllRooms();
  }

  async updateRoomStatus(
    actor: { id: number; email: string },
    roomId: number,
    status: RoomStatus,
    notes?: string,
  ) {
    const updated = await this.repo.updateRoomStatus(roomId, status, notes);
    await this.repo.logAudit({
      userId: actor.id,
      actorEmail: actor.email,
      action: `ROOM_STATUS_${status}`,
      entity: 'rooms',
      entityId: String(roomId),
      details: `Room ${updated.roomNumber} set to ${status}${notes ? ` (${notes})` : ''}`,
    });
    return updated;
  }

  async updateRoomTypePrice(
    actor: { id: number; email: string },
    roomTypeId: number,
    basePriceUsd: number,
  ) {
    const updated = await this.repo.updateRoomTypePrice(roomTypeId, basePriceUsd);
    await this.repo.logAudit({
      userId: actor.id,
      actorEmail: actor.email,
      action: 'ROOM_TYPE_PRICE_UPDATED',
      entity: 'room_types',
      entityId: String(roomTypeId),
      details: `Base price updated to $${basePriceUsd}`,
    });
    return updated;
  }

  getSeasonalRates() {
    return this.repo.getSeasonalRates();
  }

  async createSeasonalRate(
    actor: { id: number; email: string },
    data: {
      roomTypeId: number;
      title: string;
      startDate: string;
      endDate: string;
      priceOverrideUsd: number;
    },
  ) {
    const created = await this.repo.createSeasonalRate(data);
    await this.repo.logAudit({
      userId: actor.id,
      actorEmail: actor.email,
      action: 'SEASONAL_RATE_CREATED',
      entity: 'seasonal_rates',
      entityId: String(created.id),
      details: `${data.title}: $${data.priceOverrideUsd} (${data.startDate} to ${data.endDate})`,
    });
    return created;
  }

  async deleteSeasonalRate(actor: { id: number; email: string }, rateId: number) {
    await this.repo.deleteSeasonalRate(rateId);
    await this.repo.logAudit({
      userId: actor.id,
      actorEmail: actor.email,
      action: 'SEASONAL_RATE_DELETED',
      entity: 'seasonal_rates',
      entityId: String(rateId),
    });
  }

  getCoupons() {
    return this.repo.getCoupons();
  }

  async createCoupon(
    actor: { id: number; email: string },
    data: {
      code: string;
      discountType: DiscountType;
      value: number;
      validFrom: string;
      validTo: string;
    },
  ) {
    const created = await this.repo.createCoupon(data);
    await this.repo.logAudit({
      userId: actor.id,
      actorEmail: actor.email,
      action: 'COUPON_CREATED',
      entity: 'coupons',
      entityId: String(created.id),
      details: `${created.code} (${created.discountType} ${created.value})`,
    });
    return created;
  }

  async toggleCoupon(actor: { id: number; email: string }, couponId: number, isActive: boolean) {
    const updated = await this.repo.toggleCoupon(couponId, isActive);
    await this.repo.logAudit({
      userId: actor.id,
      actorEmail: actor.email,
      action: isActive ? 'COUPON_ACTIVATED' : 'COUPON_DEACTIVATED',
      entity: 'coupons',
      entityId: String(couponId),
      details: updated.code,
    });
    return updated;
  }

  async deleteCoupon(actor: { id: number; email: string }, couponId: number) {
    await this.repo.deleteCoupon(couponId);
    await this.repo.logAudit({
      userId: actor.id,
      actorEmail: actor.email,
      action: 'COUPON_DELETED',
      entity: 'coupons',
      entityId: String(couponId),
    });
  }

  getContactInquiries() {
    return this.repo.getContactInquiries();
  }

  async updateContactInquiryStatus(
    actor: { id: number; email: string },
    inquiryId: number,
    status: InquiryStatus,
  ) {
    const updated = await this.repo.updateContactInquiryStatus(inquiryId, status);
    await this.repo.logAudit({
      userId: actor.id,
      actorEmail: actor.email,
      action: `INQUIRY_${status}`,
      entity: 'contact_inquiries',
      entityId: String(inquiryId),
      details: updated.subject,
    });
    return updated;
  }

  getAllReviews() {
    return this.repo.getAllReviews();
  }

  async moderateReview(
    actor: { id: number; email: string },
    reviewId: number,
    status: ReviewStatus,
  ) {
    const updated = await this.repo.moderateReview(reviewId, status);
    await this.repo.logAudit({
      userId: actor.id,
      actorEmail: actor.email,
      action: `REVIEW_${status}`,
      entity: 'reviews',
      entityId: String(reviewId),
    });
    return updated;
  }

  async updateContentPage(
    actor: { id: number; email: string },
    slug: string,
    title: LocalizedText,
    body: LocalizedText,
  ) {
    const updated = await this.repo.updateContentPage(slug, title, body);
    await this.repo.logAudit({
      userId: actor.id,
      actorEmail: actor.email,
      action: 'CONTENT_PAGE_UPDATED',
      entity: 'content_pages',
      entityId: slug,
    });
    return updated;
  }

  getAllUsers() {
    return this.repo.getAllUsers();
  }

  async updateUserRole(
    actor: { id: number; email: string },
    targetUserId: number,
    role: UserRole,
  ) {
    const updated = await this.repo.updateUserRole(targetUserId, role);
    await this.repo.logAudit({
      userId: actor.id,
      actorEmail: actor.email,
      action: `USER_ROLE_${role}`,
      entity: 'users',
      entityId: String(targetUserId),
      details: `Changed ${updated.email} role to ${role}`,
    });
    return updated;
  }

  async updateSettings(
    actor: { id: number; email: string },
    data: Partial<HotelSettingsDTO>,
  ) {
    const updated = await this.repo.updateSettings(data);
    await this.repo.logAudit({
      userId: actor.id,
      actorEmail: actor.email,
      action: 'SETTINGS_UPDATED',
      entity: 'hotel_settings',
      entityId: '1',
    });
    return updated;
  }

  getAuditLogs() {
    return this.repo.getAuditLogs();
  }
}
