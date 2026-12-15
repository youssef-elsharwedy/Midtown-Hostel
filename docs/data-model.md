# Data model

[← Back to README](../README.md)

The PostgreSQL schema is declared in `src/db/schema.ts` with Drizzle's PostgreSQL schema helpers. `src/db/index.ts` creates the runtime `pg` pool and exports the typed Drizzle client. Database access is implemented in `src/server/infrastructure/DrizzleHotelRepository.ts`.

## Tables

| Table | Responsibility |
| --- | --- |
| `users` | Firebase UID mapping, guest profile, locale preference, and application role. |
| `room_types` | Localized room catalog, capacity, description, price, and image reference. |
| `rooms` | Physical room units and operational status, linked to a room type. |
| `room_type_amenities` | Many-to-many relationship between room types and amenities. |
| `amenities` | Localized hotel amenities and icon identifiers. |
| `seasonal_rates` | Date-range pricing overrides for a room type. |
| `coupons` | Discount code, discount type/value, validity window, and activation state. |
| `bookings` | Guest stay dates, booking reference, selected room type/unit, guest details, price, and status. |
| `payments` | Payment records linked to bookings, including provider, amount, status, and transaction reference. |
| `reviews` | Guest review, scores, moderation state, and optional booking/user associations. |
| `media_assets` | Property/room media URLs, localized alt text, and optional room-type association. |
| `content_pages` | Localized title and body keyed by page slug. |
| `contact_inquiries` | Guest contact form submissions and staff workflow status. |
| `hotel_settings` | Brand, contact, check-in/out, address, and transfer fee settings. |
| `audit_logs` | Actor, operation, affected entity, and timestamp for administrative changes. |

## Relationships and enums

- A user can have multiple bookings and reviews.
- A booking belongs to a user and room type, can have an assigned physical room, and can have related payment rows.
- Room units and seasonal rates belong to room types. Amenities join to room types through `room_type_amenities`.
- Reviews may reference a booking and user; deleting either reference preserves the review by setting that foreign key to `NULL`.
- Localized values use a JSON object with `ar`, `en`, `fr`, `de`, `it`, `es`, and `el` fields.
- Database enums cover user roles, room status, booking status, payment status, review status, and discount type.

## Schema lifecycle

The application does not run schema migrations automatically at server startup. Create and review migrations with Drizzle Kit, then apply them to the intended database before deploying the corresponding application version. The migration config is `src/db/drizzle.config.ts`; see [Operations](operations.md).

A data seed is different from a schema migration: the repository attempts initial data seeding when the room-type table is empty. See the seed warning in [Operations](operations.md) before connecting a production database.
