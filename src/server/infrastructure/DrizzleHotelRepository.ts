import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  amenities,
  auditLogs,
  bookings,
  contactInquiries,
  contentPages,
  coupons,
  hotelSettings,
  mediaAssets,
  payments,
  reviews,
  rooms,
  roomTypeAmenities,
  roomTypes,
  seasonalRates,
  users,
} from '../../db/schema.ts';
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
import {
  calculateNights,
  datesOverlap,
  type CreateBookingInput,
  type CreateReviewInput,
  type IHotelRepository,
  type ModifyBookingInput,
} from '../domain/interfaces.ts';
import {
  SEED_AMENITIES,
  SEED_CONTENT_PAGES,
  SEED_MEDIA_ASSETS,
  SEED_REVIEWS,
  SEED_ROOM_TYPES,
  SEED_SETTINGS,
} from './seedData.ts';

let seedingPromise: Promise<void> | null = null;

function sanitizeDbError(context: string, error: unknown): Error {
  console.error(`[DB Error] ${context}:`, error);
  return new Error(`Service temporarily unavailable (${context}).`, { cause: error });
}

export class DrizzleHotelRepository implements IHotelRepository {
  async ensureSeeded(): Promise<void> {
    if (seedingPromise) {
      return seedingPromise;
    }

    seedingPromise = (async () => {
      try {
        const existingRooms = await db.select({ count: sql<number>`count(*)::int` }).from(roomTypes);
        if ((existingRooms[0]?.count ?? 0) > 0) {
          return;
        }

        await db.insert(hotelSettings).values(SEED_SETTINGS);

        const insertedAmenities = await db
          .insert(amenities)
          .values(SEED_AMENITIES)
          .returning();

        for (const rtSeed of SEED_ROOM_TYPES) {
          const [insertedRt] = await db
            .insert(roomTypes)
            .values({
              slug: rtSeed.slug,
              name: rtSeed.name,
              description: rtSeed.description,
              sizeM2: rtSeed.sizeM2,
              capacity: rtSeed.capacity,
              bedConfig: rtSeed.bedConfig,
              viewType: rtSeed.viewType,
              hasBalcony: rtSeed.hasBalcony,
              basePriceUsd: rtSeed.basePriceUsd,
              imageUrl: rtSeed.imageUrl,
            })
            .returning();

          if (insertedRt) {
            await db.insert(rooms).values(
              rtSeed.rooms.map((roomNum) => ({
                roomNumber: roomNum,
                floor: Number.parseInt(roomNum.charAt(0), 10) || 1,
                roomTypeId: insertedRt.id,
                status: 'AVAILABLE' as const,
              })),
            );

            await db.insert(roomTypeAmenities).values(
              insertedAmenities.map((am) => ({
                roomTypeId: insertedRt.id,
                amenityId: am.id,
              })),
            );
          }
        }

        await db.insert(coupons).values([
          {
            code: 'CAIRO15',
            discountType: 'PERCENTAGE',
            value: '15.00',
            validFrom: '2025-01-01',
            validTo: '2028-12-31',
            isActive: true,
          },
          {
            code: 'WELCOME20',
            discountType: 'FIXED',
            value: '20.00',
            validFrom: '2025-01-01',
            validTo: '2028-12-31',
            isActive: true,
          },
        ]);

        const allRts = await db.select().from(roomTypes);
        if (allRts.length > 0) {
          await db.insert(seasonalRates).values({
            roomTypeId: allRts[2]?.id ?? allRts[0].id,
            title: 'Winter Cultural Season',
            startDate: '2026-12-01',
            endDate: '2027-02-28',
            priceOverrideUsd: '134.00',
          });
        }

        await db.insert(reviews).values(SEED_REVIEWS);
        await db.insert(contentPages).values(SEED_CONTENT_PAGES);
        await db.insert(mediaAssets).values(SEED_MEDIA_ASSETS);
      } catch (err) {
        seedingPromise = null;
        throw sanitizeDbError('seed', err);
      }
    })();

    return seedingPromise;
  }

  async getSettings(): Promise<HotelSettingsDTO> {
    try {
      await this.ensureSeeded();
      const [row] = await db.select().from(hotelSettings).limit(1);
      if (!row) {
        return {
          brandName: SEED_SETTINGS.brandName,
          checkInTime: SEED_SETTINGS.checkInTime,
          checkOutTime: SEED_SETTINGS.checkOutTime,
          address: SEED_SETTINGS.address,
          contactEmail: SEED_SETTINGS.contactEmail,
          contactPhone: SEED_SETTINGS.contactPhone,
          airportTransferFeeUsd: Number(SEED_SETTINGS.airportTransferFeeUsd),
        };
      }
      return {
        brandName: row.brandName,
        checkInTime: row.checkInTime,
        checkOutTime: row.checkOutTime,
        address: row.address,
        contactEmail: row.contactEmail,
        contactPhone: row.contactPhone,
        airportTransferFeeUsd: Number(row.airportTransferFeeUsd),
      };
    } catch (error) {
      throw sanitizeDbError('getSettings', error);
    }
  }

  async updateSettings(data: Partial<HotelSettingsDTO>): Promise<HotelSettingsDTO> {
    try {
      await this.ensureSeeded();
      const [existing] = await db.select().from(hotelSettings).limit(1);
      if (!existing) throw new Error('Settings record missing');
      const [updated] = await db
        .update(hotelSettings)
        .set({
          brandName: data.brandName ?? existing.brandName,
          checkInTime: data.checkInTime ?? existing.checkInTime,
          checkOutTime: data.checkOutTime ?? existing.checkOutTime,
          address: data.address ?? existing.address,
          contactEmail: data.contactEmail ?? existing.contactEmail,
          contactPhone: data.contactPhone ?? existing.contactPhone,
          airportTransferFeeUsd:
            data.airportTransferFeeUsd !== undefined
              ? data.airportTransferFeeUsd.toFixed(2)
              : existing.airportTransferFeeUsd,
          updatedAt: new Date(),
        })
        .where(eq(hotelSettings.id, existing.id))
        .returning();

      return {
        brandName: updated.brandName,
        checkInTime: updated.checkInTime,
        checkOutTime: updated.checkOutTime,
        address: updated.address,
        contactEmail: updated.contactEmail,
        contactPhone: updated.contactPhone,
        airportTransferFeeUsd: Number(updated.airportTransferFeeUsd),
      };
    } catch (error) {
      throw sanitizeDbError('updateSettings', error);
    }
  }

  async getAmenities(): Promise<AmenityDTO[]> {
    try {
      await this.ensureSeeded();
      return await db.select().from(amenities).orderBy(amenities.id);
    } catch (error) {
      throw sanitizeDbError('getAmenities', error);
    }
  }

  async getRoomTypes(checkIn?: string, checkOut?: string, guests?: number): Promise<RoomTypeDTO[]> {
    try {
      await this.ensureSeeded();
      const rts = await db.select().from(roomTypes).orderBy(roomTypes.id);
      const allRooms = await db.select().from(rooms);
      const allRates = await db.select().from(seasonalRates);
      const allLinks = await db.select().from(roomTypeAmenities);
      const allAmenities = await db.select().from(amenities);
      const amenityMap = new Map(allAmenities.map((a) => [a.id, a]));

      let overlappingBookings: Array<{ roomTypeId: number }> = [];
      if (checkIn && checkOut) {
        const activeBookings = await db
          .select({
            roomTypeId: bookings.roomTypeId,
            checkIn: bookings.checkIn,
            checkOut: bookings.checkOut,
          })
          .from(bookings)
          .where(inArray(bookings.status, ['PENDING', 'CONFIRMED']));

        overlappingBookings = activeBookings.filter((b) =>
          datesOverlap(checkIn, checkOut, b.checkIn, b.checkOut),
        );
      }

      return rts
        .filter((rt) => (guests ? rt.capacity >= guests : true))
        .map((rt) => {
          const totalAvailableUnits = allRooms.filter(
            (r) => r.roomTypeId === rt.id && r.status === 'AVAILABLE',
          ).length;
          const bookedCount = overlappingBookings.filter((b) => b.roomTypeId === rt.id).length;
          const availableRoomsCount = Math.max(0, totalAvailableUnits - bookedCount);

          let effectivePriceUsd = Number(rt.basePriceUsd);
          if (checkIn) {
            const matchedRate = allRates.find(
              (sr) => sr.roomTypeId === rt.id && sr.startDate <= checkIn && sr.endDate >= checkIn,
            );
            if (matchedRate) {
              effectivePriceUsd = Number(matchedRate.priceOverrideUsd);
            }
          }

          const rtAmenities = allLinks
            .filter((l) => l.roomTypeId === rt.id)
            .map((l) => amenityMap.get(l.amenityId))
            .filter((a): a is AmenityDTO => Boolean(a));

          return {
            id: rt.id,
            slug: rt.slug,
            name: rt.name,
            description: rt.description,
            sizeM2: rt.sizeM2,
            capacity: rt.capacity,
            bedConfig: rt.bedConfig,
            viewType: rt.viewType,
            hasBalcony: rt.hasBalcony,
            basePriceUsd: Number(rt.basePriceUsd),
            effectivePriceUsd,
            availableRoomsCount,
            imageUrl: rt.imageUrl,
            isActive: rt.isActive,
            amenities: rtAmenities,
          };
        });
    } catch (error) {
      throw sanitizeDbError('getRoomTypes', error);
    }
  }

  async getRoomTypeBySlug(slug: string, checkIn?: string, checkOut?: string): Promise<RoomTypeDTO | null> {
    const all = await this.getRoomTypes(checkIn, checkOut);
    return all.find((r) => r.slug === slug) ?? null;
  }

  async getMediaAssets(): Promise<MediaAssetDTO[]> {
    try {
      await this.ensureSeeded();
      return await db.select().from(mediaAssets).orderBy(mediaAssets.id);
    } catch (error) {
      throw sanitizeDbError('getMediaAssets', error);
    }
  }

  async getContentPages(): Promise<ContentPageDTO[]> {
    try {
      await this.ensureSeeded();
      let rows = await db.select().from(contentPages).orderBy(contentPages.id);
      const existingSlugs = new Set(rows.map((r) => r.slug));
      const missingSeeds = SEED_CONTENT_PAGES.filter((seed) => !existingSlugs.has(seed.slug));
      if (missingSeeds.length > 0) {
        await db.insert(contentPages).values(missingSeeds);
        rows = await db.select().from(contentPages).orderBy(contentPages.id);
      }
      return rows.map((r) => ({
        ...r,
        updatedAt: r.updatedAt.toISOString(),
      }));
    } catch (error) {
      throw sanitizeDbError('getContentPages', error);
    }
  }

  async updateContentPage(slug: string, title: LocalizedText, body: LocalizedText): Promise<ContentPageDTO> {
    try {
      const [updated] = await db
        .update(contentPages)
        .set({ title, body, updatedAt: new Date() })
        .where(eq(contentPages.slug, slug))
        .returning();
      if (!updated) throw new Error('Content page not found');
      return {
        ...updated,
        updatedAt: updated.updatedAt.toISOString(),
      };
    } catch (error) {
      throw sanitizeDbError('updateContentPage', error);
    }
  }

  async getApprovedReviews(): Promise<ReviewDTO[]> {
    try {
      await this.ensureSeeded();
      const rows = await db
        .select()
        .from(reviews)
        .where(eq(reviews.status, 'APPROVED'))
        .orderBy(desc(reviews.createdAt));

      return rows.map((r) => ({
        id: r.id,
        authorName: r.authorName,
        country: r.country,
        rating: r.rating,
        cleanlinessScore: r.cleanlinessScore,
        locationScore: r.locationScore,
        staffScore: r.staffScore,
        breakfastScore: r.breakfastScore,
        comment: r.comment,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      }));
    } catch (error) {
      throw sanitizeDbError('getApprovedReviews', error);
    }
  }

  async createContactInquiry(data: {
    fullName: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
  }): Promise<void> {
    try {
      await db.insert(contactInquiries).values(data);
    } catch (error) {
      throw sanitizeDbError('createContactInquiry', error);
    }
  }

  async validateCoupon(
    code: string,
    subtotalUsd: number,
  ): Promise<{ valid: boolean; discountUsd: number; message: string }> {
    try {
      const cleanCode = code.trim().toUpperCase();
      if (!cleanCode) {
        return { valid: false, discountUsd: 0, message: 'Empty code' };
      }
      const [coupon] = await db
        .select()
        .from(coupons)
        .where(and(eq(coupons.code, cleanCode), eq(coupons.isActive, true)))
        .limit(1);

      if (!coupon) {
        return { valid: false, discountUsd: 0, message: 'Invalid or expired coupon' };
      }

      const today = new Date().toISOString().slice(0, 10);
      if (today < coupon.validFrom || today > coupon.validTo) {
        return { valid: false, discountUsd: 0, message: 'Coupon outside validity window' };
      }

      const value = Number(coupon.value);
      const rawDiscount =
        coupon.discountType === 'PERCENTAGE' ? (subtotalUsd * value) / 100 : value;
      const discountUsd = Math.min(subtotalUsd, Math.round(rawDiscount * 100) / 100);

      return { valid: true, discountUsd, message: 'Applied' };
    } catch (error) {
      throw sanitizeDbError('validateCoupon', error);
    }
  }

  async createBookingWithPayment(input: CreateBookingInput): Promise<BookingDTO> {
    try {
      const nights = calculateNights(input.checkIn, input.checkOut);
      if (nights <= 0) {
        throw new Error('Check-out date must be after check-in date');
      }

      const availableTypes = await this.getRoomTypes(input.checkIn, input.checkOut);
      const selectedType = availableTypes.find((rt) => rt.id === input.roomTypeId);
      if (!selectedType) {
        throw new Error('Selected room type does not exist');
      }
      if (input.guestsCount > selectedType.capacity) {
        throw new Error('Guest count exceeds room capacity');
      }
      if ((selectedType.availableRoomsCount ?? 0) <= 0) {
        throw new Error('No units available for the selected dates');
      }

      const settingsRow = await this.getSettings();
      const nightlyRate = selectedType.effectivePriceUsd ?? selectedType.basePriceUsd;
      const roomSubtotal = Math.round(nightlyRate * nights * 100) / 100;
      const transferFeeUsd = input.airportTransfer ? settingsRow.airportTransferFeeUsd : 0;
      const subtotal = Math.round((roomSubtotal + transferFeeUsd) * 100) / 100;
      let discountUsd = 0;
      let appliedCoupon: string | null = null;

      if (input.couponCode && input.couponCode.trim().length > 0) {
        const couponRes = await this.validateCoupon(input.couponCode, roomSubtotal);
        if (couponRes.valid) {
          discountUsd = couponRes.discountUsd;
          appliedCoupon = input.couponCode.trim().toUpperCase();
        }
      }

      const totalPriceUsd = Math.max(0, Math.round((subtotal - discountUsd) * 100) / 100);
      const bookingRef = `MSC-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

      const requestParts: string[] = [];
      if (input.airportTransfer) {
        requestParts.push(`[Airport Transfer +$${transferFeeUsd}]`);
      }
      if (input.arrivalTime) {
        requestParts.push(`[Arrival: ${input.arrivalTime}]`);
      }
      if (input.specialRequests && input.specialRequests.trim()) {
        requestParts.push(input.specialRequests.trim());
      }
      const combinedSpecialRequests = requestParts.join(' · ');

      const created = await db.transaction(async (tx) => {
        const candidateRooms = await tx
          .select()
          .from(rooms)
          .where(and(eq(rooms.roomTypeId, input.roomTypeId), eq(rooms.status, 'AVAILABLE')));

        const activeBookings = await tx
          .select()
          .from(bookings)
          .where(
            and(
              eq(bookings.roomTypeId, input.roomTypeId),
              inArray(bookings.status, ['PENDING', 'CONFIRMED']),
            ),
          );

        const occupiedRoomIds = new Set(
          activeBookings
            .filter((b) => datesOverlap(input.checkIn, input.checkOut, b.checkIn, b.checkOut))
            .map((b) => b.roomId)
            .filter((id): id is number => id !== null),
        );

        const freeUnit = candidateRooms.find((r) => !occupiedRoomIds.has(r.id));
        if (!freeUnit) {
          throw new Error('No physical unit available for these dates');
        }

        const [insertedBooking] = await tx
          .insert(bookings)
          .values({
            bookingRef,
            userId: input.userId,
            roomTypeId: input.roomTypeId,
            roomId: freeUnit.id,
            checkIn: input.checkIn,
            checkOut: input.checkOut,
            guestsCount: input.guestsCount,
            guestName: input.guestName,
            guestEmail: input.guestEmail,
            guestPhone: input.guestPhone,
            specialRequests: combinedSpecialRequests,
            couponCode: appliedCoupon,
            discountUsd: discountUsd.toFixed(2),
            totalPriceUsd: totalPriceUsd.toFixed(2),
            status: 'CONFIRMED',
          })
          .returning();

        const txRef = `PAY-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
        await tx.insert(payments).values({
          bookingId: insertedBooking.id,
          provider: input.paymentProvider || 'PAYMOB_CARD',
          amountUsd: totalPriceUsd.toFixed(2),
          status: 'PAID',
          transactionRef: txRef,
        });

        return {
          booking: insertedBooking,
          roomNumber: freeUnit.roomNumber,
          transactionRef: txRef,
        };
      });

      return {
        id: created.booking.id,
        bookingRef: created.booking.bookingRef,
        userId: created.booking.userId,
        roomTypeId: created.booking.roomTypeId,
        roomId: created.booking.roomId,
        roomNumber: created.roomNumber,
        roomTypeName: selectedType.name,
        roomTypeImage: selectedType.imageUrl,
        checkIn: created.booking.checkIn,
        checkOut: created.booking.checkOut,
        guestsCount: created.booking.guestsCount,
        guestName: created.booking.guestName,
        guestEmail: created.booking.guestEmail,
        guestPhone: created.booking.guestPhone,
        specialRequests: created.booking.specialRequests,
        couponCode: created.booking.couponCode,
        discountUsd: Number(created.booking.discountUsd),
        totalPriceUsd: Number(created.booking.totalPriceUsd),
        status: created.booking.status,
        paymentStatus: 'PAID',
        transactionRef: created.transactionRef,
        createdAt: created.booking.createdAt.toISOString(),
      };
    } catch (error) {
      if (error instanceof Error && (
        error.message.includes('date') ||
        error.message.includes('capacity') ||
        error.message.includes('available') ||
        error.message.includes('exist')
      )) {
        throw error;
      }
      throw sanitizeDbError('createBookingWithPayment', error);
    }
  }

  private async hydrateBookings(rows: Array<typeof bookings.$inferSelect>): Promise<BookingDTO[]> {
    if (rows.length === 0) return [];
    const allRts = await db.select().from(roomTypes);
    const allRooms = await db.select().from(rooms);
    const allPayments = await db.select().from(payments);

    const rtMap = new Map(allRts.map((r) => [r.id, r]));
    const roomMap = new Map(allRooms.map((r) => [r.id, r]));
    const payMap = new Map(allPayments.map((p) => [p.bookingId, p]));

    return rows.map((b) => {
      const rt = rtMap.get(b.roomTypeId);
      const rm = b.roomId ? roomMap.get(b.roomId) : undefined;
      const py = payMap.get(b.id);
      return {
        id: b.id,
        bookingRef: b.bookingRef,
        userId: b.userId,
        roomTypeId: b.roomTypeId,
        roomId: b.roomId,
        roomNumber: rm?.roomNumber ?? null,
        roomTypeName: rt?.name,
        roomTypeImage: rt?.imageUrl,
        checkIn: b.checkIn,
        checkOut: b.checkOut,
        guestsCount: b.guestsCount,
        guestName: b.guestName,
        guestEmail: b.guestEmail,
        guestPhone: b.guestPhone,
        specialRequests: b.specialRequests,
        couponCode: b.couponCode,
        discountUsd: Number(b.discountUsd),
        totalPriceUsd: Number(b.totalPriceUsd),
        status: b.status,
        paymentStatus: py?.status ?? 'PAID',
        transactionRef: py?.transactionRef ?? b.bookingRef,
        createdAt: b.createdAt.toISOString(),
      };
    });
  }

  async getBookingsForUser(userId: number): Promise<BookingDTO[]> {
    try {
      const rows = await db
        .select()
        .from(bookings)
        .where(eq(bookings.userId, userId))
        .orderBy(desc(bookings.createdAt));
      return await this.hydrateBookings(rows);
    } catch (error) {
      throw sanitizeDbError('getBookingsForUser', error);
    }
  }

  async cancelUserBooking(userId: number, bookingId: number): Promise<BookingDTO> {
    try {
      const [updated] = await db
        .update(bookings)
        .set({ status: 'CANCELLED', updatedAt: new Date() })
        .where(and(eq(bookings.id, bookingId), eq(bookings.userId, userId)))
        .returning();
      if (!updated) throw new Error('Booking not found');
      const [hydrated] = await this.hydrateBookings([updated]);
      return hydrated;
    } catch (error) {
      throw sanitizeDbError('cancelUserBooking', error);
    }
  }

  async updateUserBookingRequests(
    userId: number,
    bookingId: number,
    specialRequests: string,
  ): Promise<BookingDTO> {
    try {
      const [updated] = await db
        .update(bookings)
        .set({ specialRequests, updatedAt: new Date() })
        .where(and(eq(bookings.id, bookingId), eq(bookings.userId, userId)))
        .returning();
      if (!updated) throw new Error('Booking not found');
      const [hydrated] = await this.hydrateBookings([updated]);
      return hydrated;
    } catch (error) {
      throw sanitizeDbError('updateUserBookingRequests', error);
    }
  }

  async lookupPublicBooking(
    bookingRef: string,
    email: string,
  ): Promise<PublicBookingLookupDTO | null> {
    try {
      await this.ensureSeeded();
      const refClean = bookingRef.trim().toUpperCase();
      const emailClean = email.trim().toLowerCase();
      if (!refClean || !emailClean) return null;

      const rows = await db
        .select()
        .from(bookings)
        .where(eq(bookings.bookingRef, refClean))
        .limit(1);
      const match = rows[0];
      if (!match || match.guestEmail.trim().toLowerCase() !== emailClean) {
        return null;
      }
      const [hydrated] = await this.hydrateBookings([match]);
      return {
        bookingRef: hydrated.bookingRef,
        status: hydrated.status,
        checkIn: hydrated.checkIn,
        checkOut: hydrated.checkOut,
        guestsCount: hydrated.guestsCount,
        roomNumber: hydrated.roomNumber ?? null,
        roomTypeName: hydrated.roomTypeName,
        totalPriceUsd: hydrated.totalPriceUsd,
        specialRequests: hydrated.specialRequests,
      };
    } catch (error) {
      throw sanitizeDbError('lookupPublicBooking', error);
    }
  }

  async modifyUserBooking(
    userId: number,
    bookingId: number,
    input: ModifyBookingInput,
  ): Promise<BookingDTO> {
    try {
      const nights = calculateNights(input.checkIn, input.checkOut);
      if (nights <= 0) {
        throw new Error('Check-out date must be after check-in date');
      }

      const [existing] = await db
        .select()
        .from(bookings)
        .where(and(eq(bookings.id, bookingId), eq(bookings.userId, userId)))
        .limit(1);

      if (!existing) throw new Error('Booking not found');
      if (existing.status === 'CANCELLED' || existing.status === 'COMPLETED') {
        throw new Error('Cancelled or completed reservations cannot be modified');
      }

      const allTypes = await this.getRoomTypes(input.checkIn, input.checkOut);
      const rt = allTypes.find((r) => r.id === existing.roomTypeId);
      if (!rt) throw new Error('Room type not found');
      if (input.guestsCount > rt.capacity) {
        throw new Error('Guest count exceeds room capacity');
      }

      const updated = await db.transaction(async (tx) => {
        const candidateRooms = await tx
          .select()
          .from(rooms)
          .where(and(eq(rooms.roomTypeId, existing.roomTypeId), eq(rooms.status, 'AVAILABLE')));

        const activeBookings = await tx
          .select()
          .from(bookings)
          .where(
            and(
              eq(bookings.roomTypeId, existing.roomTypeId),
              inArray(bookings.status, ['PENDING', 'CONFIRMED']),
            ),
          );

        const occupiedRoomIds = new Set(
          activeBookings
            .filter(
              (b) =>
                b.id !== existing.id &&
                datesOverlap(input.checkIn, input.checkOut, b.checkIn, b.checkOut),
            )
            .map((b) => b.roomId)
            .filter((id): id is number => id !== null),
        );

        const keepCurrent =
          existing.roomId &&
          candidateRooms.some((r) => r.id === existing.roomId) &&
          !occupiedRoomIds.has(existing.roomId);

        const assignedUnit = keepCurrent
          ? candidateRooms.find((r) => r.id === existing.roomId)!
          : candidateRooms.find((r) => !occupiedRoomIds.has(r.id));

        if (!assignedUnit) {
          throw new Error('No units available for the new dates');
        }

        const nightlyRate = rt.effectivePriceUsd ?? rt.basePriceUsd;
        const subtotal = Math.round(nightlyRate * nights * 100) / 100;
        let discountUsd = 0;
        if (existing.couponCode) {
          const couponRes = await this.validateCoupon(existing.couponCode, subtotal);
          if (couponRes.valid) discountUsd = couponRes.discountUsd;
        }
        const totalPriceUsd = Math.max(0, Math.round((subtotal - discountUsd) * 100) / 100);

        const [row] = await tx
          .update(bookings)
          .set({
            checkIn: input.checkIn,
            checkOut: input.checkOut,
            guestsCount: input.guestsCount,
            roomId: assignedUnit.id,
            guestPhone: input.guestPhone !== undefined ? input.guestPhone : existing.guestPhone,
            specialRequests:
              input.specialRequests !== undefined ? input.specialRequests : existing.specialRequests,
            discountUsd: discountUsd.toFixed(2),
            totalPriceUsd: totalPriceUsd.toFixed(2),
            updatedAt: new Date(),
          })
          .where(eq(bookings.id, existing.id))
          .returning();

        await tx
          .update(payments)
          .set({ amountUsd: totalPriceUsd.toFixed(2) })
          .where(eq(payments.bookingId, existing.id));

        return row;
      });

      const [hydrated] = await this.hydrateBookings([updated]);
      return hydrated;
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message.includes('date') ||
          error.message.includes('capacity') ||
          error.message.includes('available') ||
          error.message.includes('modified') ||
          error.message.includes('not found'))
      ) {
        throw error;
      }
      throw sanitizeDbError('modifyUserBooking', error);
    }
  }

  async createReview(input: CreateReviewInput): Promise<ReviewDTO> {
    try {
      const [inserted] = await db
        .insert(reviews)
        .values({
          userId: input.userId,
          bookingId: input.bookingId ?? null,
          authorName: input.authorName,
          country: input.country,
          rating: input.rating,
          cleanlinessScore: input.cleanlinessScore,
          locationScore: input.locationScore,
          staffScore: input.staffScore,
          breakfastScore: input.breakfastScore,
          comment: input.comment,
          status: 'PENDING',
        })
        .returning();

      return {
        id: inserted.id,
        authorName: inserted.authorName,
        country: inserted.country,
        rating: inserted.rating,
        cleanlinessScore: inserted.cleanlinessScore,
        locationScore: inserted.locationScore,
        staffScore: inserted.staffScore,
        breakfastScore: inserted.breakfastScore,
        comment: inserted.comment,
        status: inserted.status,
        createdAt: inserted.createdAt.toISOString(),
      };
    } catch (error) {
      throw sanitizeDbError('createReview', error);
    }
  }

  async getUserReviews(userId: number): Promise<ReviewDTO[]> {
    try {
      const rows = await db
        .select()
        .from(reviews)
        .where(eq(reviews.userId, userId))
        .orderBy(desc(reviews.createdAt));

      return rows.map((r) => ({
        id: r.id,
        authorName: r.authorName,
        country: r.country,
        rating: r.rating,
        cleanlinessScore: r.cleanlinessScore,
        locationScore: r.locationScore,
        staffScore: r.staffScore,
        breakfastScore: r.breakfastScore,
        comment: r.comment,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      }));
    } catch (error) {
      throw sanitizeDbError('getUserReviews', error);
    }
  }

  async updateUserProfile(
    userId: number,
    data: { fullName?: string; phone?: string; preferredLocale?: string },
  ): Promise<UserProfileDTO> {
    try {
      const [existing] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!existing) throw new Error('User not found');

      const [updated] = await db
        .update(users)
        .set({
          fullName: data.fullName ?? existing.fullName,
          phone: data.phone ?? existing.phone,
          preferredLocale: data.preferredLocale ?? existing.preferredLocale,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning();

      return {
        id: updated.id,
        uid: updated.uid,
        email: updated.email,
        fullName: updated.fullName,
        phone: updated.phone,
        role: updated.role,
        preferredLocale: updated.preferredLocale as UserProfileDTO['preferredLocale'],
        twoFactorEnabled: updated.twoFactorEnabled,
        createdAt: updated.createdAt.toISOString(),
      };
    } catch (error) {
      throw sanitizeDbError('updateUserProfile', error);
    }
  }

  async deleteUserAccount(userId: number): Promise<void> {
    try {
      await db.delete(users).where(eq(users.id, userId));
    } catch (error) {
      throw sanitizeDbError('deleteUserAccount', error);
    }
  }

  async getAdminOverview(): Promise<AdminOverviewDTO> {
    try {
      await this.ensureSeeded();
      const allRooms = await db.select().from(rooms);
      const allBookings = await db.select().from(bookings);
      const allRts = await db.select().from(roomTypes);
      const pendingRev = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(reviews)
        .where(eq(reviews.status, 'PENDING'));
      const openInq = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(contactInquiries)
        .where(inArray(contactInquiries.status, ['NEW', 'IN_PROGRESS']));

      const today = new Date().toISOString().slice(0, 10);
      const occupiedToday = allBookings.filter(
        (b) => b.status === 'CONFIRMED' && b.checkIn <= today && b.checkOut > today,
      ).length;
      const arrivalsToday = allBookings.filter(
        (b) => (b.status === 'CONFIRMED' || b.status === 'PENDING') && b.checkIn === today,
      ).length;
      const departuresToday = allBookings.filter(
        (b) => b.status === 'CONFIRMED' && b.checkOut === today,
      ).length;

      const totalRooms = allRooms.filter((r) => r.status === 'AVAILABLE').length || allRooms.length;
      const occupancyRate =
        totalRooms > 0 ? Math.min(100, Math.round((occupiedToday / totalRooms) * 100)) : 0;

      const activeBookings = allBookings.filter((b) => b.status !== 'CANCELLED');
      const totalRevenueUsd = activeBookings.reduce((sum, b) => sum + Number(b.totalPriceUsd), 0);
      const totalRoomNightsSold = activeBookings.reduce(
        (sum, b) => sum + Math.max(1, calculateNights(b.checkIn, b.checkOut)),
        0,
      );
      const adrUsd =
        totalRoomNightsSold > 0
          ? Math.round((totalRevenueUsd / totalRoomNightsSold) * 100) / 100
          : 0;
      const revParUsd = Math.round(((adrUsd * occupancyRate) / 100) * 100) / 100;

      const rtMap = new Map(allRts.map((r) => [r.id, r.name.en]));
      const byRtMap = new Map<string, { count: number; revenue: number }>();
      for (const b of activeBookings) {
        const key = rtMap.get(b.roomTypeId) ?? 'Suite';
        const cur = byRtMap.get(key) ?? { count: 0, revenue: 0 };
        cur.count += 1;
        cur.revenue += Number(b.totalPriceUsd);
        byRtMap.set(key, cur);
      }

      const monthMap = new Map<string, { revenue: number; bookings: number }>();
      for (const b of activeBookings) {
        const m = b.checkIn.slice(0, 7);
        const cur = monthMap.get(m) ?? { revenue: 0, bookings: 0 };
        cur.revenue += Number(b.totalPriceUsd);
        cur.bookings += 1;
        monthMap.set(m, cur);
      }

      const revenueByMonth = Array.from(monthMap.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([month, v]) => ({ month, revenue: Math.round(v.revenue), bookings: v.bookings }));

      return {
        totalRooms: allRooms.length,
        occupiedToday,
        occupancyRate,
        totalRevenueUsd: Math.round(totalRevenueUsd * 100) / 100,
        adrUsd,
        revParUsd,
        pendingBookings: allBookings.filter((b) => b.status === 'PENDING').length,
        confirmedBookings: allBookings.filter((b) => b.status === 'CONFIRMED').length,
        pendingReviews: pendingRev[0]?.count ?? 0,
        openInquiries: openInq[0]?.count ?? 0,
        arrivalsToday,
        departuresToday,
        revenueByMonth,
        bookingsByRoomType: Array.from(byRtMap.entries()).map(([name, v]) => ({
          name,
          count: v.count,
          revenue: Math.round(v.revenue),
        })),
      };
    } catch (error) {
      throw sanitizeDbError('getAdminOverview', error);
    }
  }

  async getAllBookings(): Promise<BookingDTO[]> {
    try {
      const rows = await db.select().from(bookings).orderBy(desc(bookings.createdAt));
      return await this.hydrateBookings(rows);
    } catch (error) {
      throw sanitizeDbError('getAllBookings', error);
    }
  }

  async updateBookingStatus(
    bookingId: number,
    status: BookingStatus,
    roomId?: number | null,
  ): Promise<BookingDTO> {
    try {
      const [existing] = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
      if (!existing) throw new Error('Booking not found');
      const [updated] = await db
        .update(bookings)
        .set({
          status,
          roomId: roomId !== undefined ? roomId : existing.roomId,
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, bookingId))
        .returning();
      const [hydrated] = await this.hydrateBookings([updated]);
      return hydrated;
    } catch (error) {
      throw sanitizeDbError('updateBookingStatus', error);
    }
  }

  async getAllRooms(): Promise<RoomUnitDTO[]> {
    try {
      await this.ensureSeeded();
      const allRooms = await db.select().from(rooms).orderBy(rooms.roomNumber);
      const allRts = await db.select().from(roomTypes);
      const rtMap = new Map(allRts.map((r) => [r.id, r.name]));
      return allRooms.map((r) => ({
        id: r.id,
        roomNumber: r.roomNumber,
        floor: r.floor,
        roomTypeId: r.roomTypeId,
        roomTypeName: rtMap.get(r.roomTypeId),
        status: r.status,
        notes: r.notes,
      }));
    } catch (error) {
      throw sanitizeDbError('getAllRooms', error);
    }
  }

  async updateRoomStatus(roomId: number, status: RoomStatus, notes?: string): Promise<RoomUnitDTO> {
    try {
      const [existing] = await db.select().from(rooms).where(eq(rooms.id, roomId)).limit(1);
      if (!existing) throw new Error('Room not found');
      const [updated] = await db
        .update(rooms)
        .set({
          status,
          notes: notes !== undefined ? notes : existing.notes,
        })
        .where(eq(rooms.id, roomId))
        .returning();

      const [rt] = await db
        .select()
        .from(roomTypes)
        .where(eq(roomTypes.id, updated.roomTypeId))
        .limit(1);
      return {
        id: updated.id,
        roomNumber: updated.roomNumber,
        floor: updated.floor,
        roomTypeId: updated.roomTypeId,
        roomTypeName: rt?.name,
        status: updated.status,
        notes: updated.notes,
      };
    } catch (error) {
      throw sanitizeDbError('updateRoomStatus', error);
    }
  }

  async updateRoomTypePrice(roomTypeId: number, basePriceUsd: number): Promise<RoomTypeDTO> {
    try {
      const [updated] = await db
        .update(roomTypes)
        .set({ basePriceUsd: basePriceUsd.toFixed(2) })
        .where(eq(roomTypes.id, roomTypeId))
        .returning();
      if (!updated) throw new Error('Room type not found');
      const all = await this.getRoomTypes();
      const match = all.find((r) => r.id === updated.id);
      if (!match) throw new Error('Room type lookup failed');
      return match;
    } catch (error) {
      throw sanitizeDbError('updateRoomTypePrice', error);
    }
  }

  async getSeasonalRates(): Promise<SeasonalRateDTO[]> {
    try {
      const rows = await db.select().from(seasonalRates).orderBy(seasonalRates.startDate);
      return rows.map((r) => ({
        id: r.id,
        roomTypeId: r.roomTypeId,
        title: r.title,
        startDate: r.startDate,
        endDate: r.endDate,
        priceOverrideUsd: Number(r.priceOverrideUsd),
      }));
    } catch (error) {
      throw sanitizeDbError('getSeasonalRates', error);
    }
  }

  async createSeasonalRate(data: {
    roomTypeId: number;
    title: string;
    startDate: string;
    endDate: string;
    priceOverrideUsd: number;
  }): Promise<SeasonalRateDTO> {
    try {
      const [inserted] = await db
        .insert(seasonalRates)
        .values({
          roomTypeId: data.roomTypeId,
          title: data.title,
          startDate: data.startDate,
          endDate: data.endDate,
          priceOverrideUsd: data.priceOverrideUsd.toFixed(2),
        })
        .returning();
      return {
        id: inserted.id,
        roomTypeId: inserted.roomTypeId,
        title: inserted.title,
        startDate: inserted.startDate,
        endDate: inserted.endDate,
        priceOverrideUsd: Number(inserted.priceOverrideUsd),
      };
    } catch (error) {
      throw sanitizeDbError('createSeasonalRate', error);
    }
  }

  async deleteSeasonalRate(rateId: number): Promise<void> {
    try {
      await db.delete(seasonalRates).where(eq(seasonalRates.id, rateId));
    } catch (error) {
      throw sanitizeDbError('deleteSeasonalRate', error);
    }
  }

  async getCoupons(): Promise<CouponDTO[]> {
    try {
      await this.ensureSeeded();
      const rows = await db.select().from(coupons).orderBy(coupons.id);
      return rows.map((c) => ({
        id: c.id,
        code: c.code,
        discountType: c.discountType,
        value: Number(c.value),
        validFrom: c.validFrom,
        validTo: c.validTo,
        isActive: c.isActive,
      }));
    } catch (error) {
      throw sanitizeDbError('getCoupons', error);
    }
  }

  async createCoupon(data: {
    code: string;
    discountType: DiscountType;
    value: number;
    validFrom: string;
    validTo: string;
  }): Promise<CouponDTO> {
    try {
      const cleanCode = data.code.trim().toUpperCase();
      const [inserted] = await db
        .insert(coupons)
        .values({
          code: cleanCode,
          discountType: data.discountType,
          value: data.value.toFixed(2),
          validFrom: data.validFrom,
          validTo: data.validTo,
          isActive: true,
        })
        .returning();
      return {
        id: inserted.id,
        code: inserted.code,
        discountType: inserted.discountType,
        value: Number(inserted.value),
        validFrom: inserted.validFrom,
        validTo: inserted.validTo,
        isActive: inserted.isActive,
      };
    } catch (error) {
      throw sanitizeDbError('createCoupon', error);
    }
  }

  async toggleCoupon(couponId: number, isActive: boolean): Promise<CouponDTO> {
    try {
      const [updated] = await db
        .update(coupons)
        .set({ isActive })
        .where(eq(coupons.id, couponId))
        .returning();
      if (!updated) throw new Error('Coupon not found');
      return {
        id: updated.id,
        code: updated.code,
        discountType: updated.discountType,
        value: Number(updated.value),
        validFrom: updated.validFrom,
        validTo: updated.validTo,
        isActive: updated.isActive,
      };
    } catch (error) {
      throw sanitizeDbError('toggleCoupon', error);
    }
  }

  async deleteCoupon(couponId: number): Promise<void> {
    try {
      await db.delete(coupons).where(eq(coupons.id, couponId));
    } catch (error) {
      throw sanitizeDbError('deleteCoupon', error);
    }
  }

  async getContactInquiries(): Promise<ContactInquiryDTO[]> {
    try {
      const rows = await db
        .select()
        .from(contactInquiries)
        .orderBy(desc(contactInquiries.createdAt));
      return rows.map((row) => ({
        id: row.id,
        fullName: row.fullName,
        email: row.email,
        phone: row.phone,
        subject: row.subject,
        message: row.message,
        status: (row.status as InquiryStatus) || 'NEW',
        createdAt: row.createdAt.toISOString(),
      }));
    } catch (error) {
      throw sanitizeDbError('getContactInquiries', error);
    }
  }

  async updateContactInquiryStatus(
    inquiryId: number,
    status: InquiryStatus,
  ): Promise<ContactInquiryDTO> {
    try {
      const [updated] = await db
        .update(contactInquiries)
        .set({ status })
        .where(eq(contactInquiries.id, inquiryId))
        .returning();
      if (!updated) throw new Error('Inquiry not found');
      return {
        id: updated.id,
        fullName: updated.fullName,
        email: updated.email,
        phone: updated.phone,
        subject: updated.subject,
        message: updated.message,
        status: updated.status as InquiryStatus,
        createdAt: updated.createdAt.toISOString(),
      };
    } catch (error) {
      throw sanitizeDbError('updateContactInquiryStatus', error);
    }
  }

  async getAllReviews(): Promise<ReviewDTO[]> {
    try {
      const rows = await db.select().from(reviews).orderBy(desc(reviews.createdAt));
      return rows.map((r) => ({
        id: r.id,
        authorName: r.authorName,
        country: r.country,
        rating: r.rating,
        cleanlinessScore: r.cleanlinessScore,
        locationScore: r.locationScore,
        staffScore: r.staffScore,
        breakfastScore: r.breakfastScore,
        comment: r.comment,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      }));
    } catch (error) {
      throw sanitizeDbError('getAllReviews', error);
    }
  }

  async moderateReview(reviewId: number, status: ReviewStatus): Promise<ReviewDTO> {
    try {
      const [updated] = await db
        .update(reviews)
        .set({ status })
        .where(eq(reviews.id, reviewId))
        .returning();
      if (!updated) throw new Error('Review not found');
      return {
        id: updated.id,
        authorName: updated.authorName,
        country: updated.country,
        rating: updated.rating,
        cleanlinessScore: updated.cleanlinessScore,
        locationScore: updated.locationScore,
        staffScore: updated.staffScore,
        breakfastScore: updated.breakfastScore,
        comment: updated.comment,
        status: updated.status,
        createdAt: updated.createdAt.toISOString(),
      };
    } catch (error) {
      throw sanitizeDbError('moderateReview', error);
    }
  }

  async getAllUsers(): Promise<UserProfileDTO[]> {
    try {
      const rows = await db.select().from(users).orderBy(desc(users.createdAt));
      return rows.map((u) => ({
        id: u.id,
        uid: u.uid,
        email: u.email,
        fullName: u.fullName,
        phone: u.phone,
        role: u.role,
        preferredLocale: u.preferredLocale as UserProfileDTO['preferredLocale'],
        twoFactorEnabled: u.twoFactorEnabled,
        createdAt: u.createdAt.toISOString(),
      }));
    } catch (error) {
      throw sanitizeDbError('getAllUsers', error);
    }
  }

  async updateUserRole(targetUserId: number, role: UserRole): Promise<UserProfileDTO> {
    try {
      const [updated] = await db
        .update(users)
        .set({ role, updatedAt: new Date() })
        .where(eq(users.id, targetUserId))
        .returning();
      if (!updated) throw new Error('User not found');
      return {
        id: updated.id,
        uid: updated.uid,
        email: updated.email,
        fullName: updated.fullName,
        phone: updated.phone,
        role: updated.role,
        preferredLocale: updated.preferredLocale as UserProfileDTO['preferredLocale'],
        twoFactorEnabled: updated.twoFactorEnabled,
        createdAt: updated.createdAt.toISOString(),
      };
    } catch (error) {
      throw sanitizeDbError('updateUserRole', error);
    }
  }

  async getAuditLogs(): Promise<AuditLogDTO[]> {
    try {
      const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
      return rows.map((l) => ({
        id: l.id,
        actorEmail: l.actorEmail,
        action: l.action,
        entity: l.entity,
        entityId: l.entityId,
        details: l.details,
        createdAt: l.createdAt.toISOString(),
      }));
    } catch (error) {
      throw sanitizeDbError('getAuditLogs', error);
    }
  }

  async logAudit(entry: {
    userId: number;
    actorEmail: string;
    action: string;
    entity: string;
    entityId?: string;
    details?: string;
  }): Promise<void> {
    try {
      await db.insert(auditLogs).values({
        userId: entry.userId,
        actorEmail: entry.actorEmail,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? '',
        details: entry.details ?? '',
      });
    } catch (error) {
      console.error('Audit log write failed:', error);
    }
  }
}
