# API reference

[← Back to README](../README.md)

The Express API is mounted at `/api`. Requests and responses use JSON unless noted. Protected endpoints require a Firebase ID token in the header:

```http
Authorization: Bearer <firebase-id-token>
```

The frontend's `authFetch` helper adds this header for the current signed-in user. Request bodies are validated with Zod; malformed input generally returns `400`, missing/invalid authentication returns `401`, and an authenticated user without the required role receives `403`.

## Public routes

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health response. |
| `GET` | `/api/bootstrap` | Public settings, amenities, available room types, approved reviews, content pages, and media. Optional query: `checkIn`, `checkOut` (`YYYY-MM-DD`), `guests`. |
| `GET` | `/api/rooms` | Room types, optionally filtered by `checkIn`, `checkOut`, and `guests`. |
| `POST` | `/api/coupons/validate` | Validate `{ "code": "...", "subtotalUsd": 120 }`. |
| `POST` | `/api/bookings/lookup` | Public reservation lookup using `{ "bookingRef": "...", "email": "..." }`. |
| `POST` | `/api/contact` | Submit `{ "fullName": "...", "email": "...", "phone": "...", "subject": "...", "message": "..." }`. |

## Signed-in guest routes

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/auth/me` | Resolve the verified identity to the app's user record. |
| `POST` | `/api/bookings` | Create a booking for the authenticated user. |
| `GET` | `/api/guest/bookings` | List the current user's bookings. |
| `POST` | `/api/guest/bookings/:id/cancel` | Cancel a booking belonging to the current user. |
| `PATCH` | `/api/guest/bookings/:id` | Modify guest count and stay dates. |
| `PATCH` | `/api/guest/bookings/:id/requests` | Update a booking's special requests. |
| `GET` | `/api/guest/reviews` | List the current user's reviews. |
| `POST` | `/api/guest/reviews` | Submit a review. |
| `PATCH` | `/api/guest/profile` | Update profile fields and preferred locale. |
| `DELETE` | `/api/guest/account` | Delete the current user's app account. |

## Staff and management routes

All routes below require authentication and a database role. `STAFF`, `MANAGER`, and `SUPER_ADMIN` can use staff routes. `MANAGER` and `SUPER_ADMIN` can use manager routes. Settings changes and role assignments are `SUPER_ADMIN` only.

| Access | Method | Path | Purpose |
| --- | --- | --- | --- |
| Staff | `GET` | `/api/admin/overview` | Dashboard summary. |
| Staff | `GET` | `/api/admin/bookings` | List bookings. |
| Staff | `POST` | `/api/admin/bookings` | Create a front-desk booking. |
| Staff | `PATCH` | `/api/admin/bookings/:id/status` | Change booking status or room assignment. |
| Staff | `GET` | `/api/admin/rooms` | Room inventory, room types, seasonal rates, and coupons. |
| Staff | `PATCH` | `/api/admin/rooms/:id/status` | Change an individual room's status. |
| Staff | `GET` | `/api/admin/inquiries` | List contact inquiries. |
| Staff | `PATCH` | `/api/admin/inquiries/:id` | Update inquiry status. |
| Staff | `GET` | `/api/admin/reviews` | List reviews for moderation. |
| Staff | `PATCH` | `/api/admin/reviews/:id` | Approve or reject a review. |
| Manager | `PATCH` | `/api/admin/room-types/:id/price` | Update a room-type base price. |
| Manager | `POST` | `/api/admin/seasonal-rates` | Add a seasonal price. |
| Manager | `DELETE` | `/api/admin/seasonal-rates/:id` | Remove a seasonal price. |
| Manager | `POST` | `/api/admin/coupons` | Create a coupon. |
| Manager | `PATCH` | `/api/admin/coupons/:id` | Activate or deactivate a coupon. |
| Manager | `DELETE` | `/api/admin/coupons/:id` | Delete a coupon. |
| Manager | `PUT` | `/api/admin/content/:slug` | Update localized page title and body. |
| Manager | `GET` | `/api/admin/users` | List app users. |
| Manager | `GET` | `/api/admin/audit-logs` | Read administrative audit entries. |
| Super admin | `PATCH` | `/api/admin/users/:id/role` | Assign a user role. |
| Super admin | `PUT` | `/api/admin/settings` | Update hotel settings. |

## Request behavior

- Mutating inputs are checked at the route boundary. Date values use `YYYY-MM-DD`; guest counts and text lengths have route-level bounds.
- Selected write and lookup endpoints use a shared in-memory limit of 25 requests per minute per limiter instance. This is process-local, not a distributed rate limiter.
- Errors are returned as JSON `{ "error": "..." }`; some validation errors also include field details. Avoid treating internal error messages as a stable public contract.
- Booking lookup combines the reservation reference and guest email. It should not be expanded to disclose booking details based on the reference alone.

The route definitions and exact schemas live in `src/server/presentation/routes.ts`.
