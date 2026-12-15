export type LocaleCode = 'ar' | 'en' | 'fr' | 'de' | 'it' | 'es' | 'el';

export type LocalizedText = Record<LocaleCode, string>;

export type PublicPageId = 'home' | 'rooms' | 'dining' | 'explore' | 'help' | 'policies' | 'contact';

export type UserRole = 'GUEST' | 'STAFF' | 'MANAGER' | 'SUPER_ADMIN';

export type RoomStatus = 'AVAILABLE' | 'MAINTENANCE' | 'OUT_OF_SERVICE';

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

export type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type InquiryStatus = 'NEW' | 'IN_PROGRESS' | 'RESOLVED';

export type DiscountType = 'PERCENTAGE' | 'FIXED';

export interface AmenityDTO {
  id: number;
  code: string;
  icon: string;
  name: LocalizedText;
  isHighlight: boolean;
}

export interface RoomTypeDTO {
  id: number;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  sizeM2: number;
  capacity: number;
  bedConfig: LocalizedText;
  viewType: string;
  hasBalcony: boolean;
  basePriceUsd: number;
  effectivePriceUsd?: number;
  availableRoomsCount?: number;
  imageUrl: string;
  isActive: boolean;
  amenities: AmenityDTO[];
}

export interface RoomUnitDTO {
  id: number;
  roomNumber: string;
  floor: number;
  roomTypeId: number;
  roomTypeName?: LocalizedText;
  status: RoomStatus;
  notes: string;
}

export interface SeasonalRateDTO {
  id: number;
  roomTypeId: number;
  title: string;
  startDate: string;
  endDate: string;
  priceOverrideUsd: number;
}

export interface CouponDTO {
  id: number;
  code: string;
  discountType: DiscountType;
  value: number;
  validFrom: string;
  validTo: string;
  isActive: boolean;
}

export interface ContactInquiryDTO {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
}

export interface BookingDTO {
  id: number;
  bookingRef: string;
  userId: number;
  roomTypeId: number;
  roomId: number | null;
  roomNumber?: string | null;
  roomTypeName?: LocalizedText;
  roomTypeImage?: string;
  checkIn: string;
  checkOut: string;
  guestsCount: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests: string;
  couponCode: string | null;
  discountUsd: number;
  totalPriceUsd: number;
  status: BookingStatus;
  paymentStatus?: string;
  transactionRef?: string;
  createdAt: string;
}

export interface PublicBookingLookupDTO {
  bookingRef: string;
  status: BookingStatus;
  checkIn: string;
  checkOut: string;
  guestsCount: number;
  roomNumber: string | null;
  roomTypeName?: LocalizedText;
  totalPriceUsd: number;
  specialRequests: string;
}

export interface ReviewDTO {
  id: number;
  authorName: string;
  country: string;
  rating: number;
  cleanlinessScore: number;
  locationScore: number;
  staffScore: number;
  breakfastScore: number;
  comment: string;
  status: ReviewStatus;
  createdAt: string;
}

export interface ContentPageDTO {
  id: number;
  slug: string;
  title: LocalizedText;
  body: LocalizedText;
  updatedAt: string;
}

export interface MediaAssetDTO {
  id: number;
  url: string;
  category: string;
  altText: LocalizedText;
  roomTypeId: number | null;
}

export interface UserProfileDTO {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  preferredLocale: LocaleCode;
  twoFactorEnabled: boolean;
  createdAt: string;
}

export interface HotelSettingsDTO {
  brandName: string;
  checkInTime: string;
  checkOutTime: string;
  address: LocalizedText;
  contactEmail: string;
  contactPhone: string;
  airportTransferFeeUsd: number;
}

export interface AuditLogDTO {
  id: number;
  actorEmail: string;
  action: string;
  entity: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface AdminOverviewDTO {
  totalRooms: number;
  occupiedToday: number;
  occupancyRate: number;
  totalRevenueUsd: number;
  adrUsd: number;
  revParUsd: number;
  pendingBookings: number;
  confirmedBookings: number;
  pendingReviews: number;
  openInquiries: number;
  arrivalsToday: number;
  departuresToday: number;
  revenueByMonth: Array<{ month: string; revenue: number; bookings: number }>;
  bookingsByRoomType: Array<{ name: string; count: number; revenue: number }>;
}
