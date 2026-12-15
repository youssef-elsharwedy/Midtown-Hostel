# Architecture

[← Back to README](../README.md)

Midtown Suites Cairo is a single web application with a React frontend and an Express API. In development, Vite runs as Express middleware. In production, Express serves the compiled Vite assets and continues to expose the API on the same origin.

## Runtime shape

```text
Browser
  ├── React + Vite frontend
  │     ├── Firebase Authentication client (Google sign-in)
  │     ├── Public hotel catalog and booking UI
  │     ├── Guest portal
  │     └── Staff/admin dashboard
  └── Same-origin /api requests
        └── Express routes → auth + Zod validation
              └── HotelService → IHotelRepository
                    └── DrizzleHotelRepository → PostgreSQL
```

- `server.ts` configures Express security middleware, JSON parsing, and the `/api` router. It chooses Vite middleware outside production and serves `dist/` when `NODE_ENV=production`.
- `src/App.tsx` composes the public pages, guest portal, admin dashboard, and shared controls.
- `src/contexts/AppContext.tsx` owns cross-page UI state, Firebase sign-in state, shared catalog data, locale, theme, and notifications.
- `src/server/presentation/routes.ts` is the HTTP boundary. It validates request bodies and parameters, applies authentication/role middleware, and maps service errors to HTTP responses.
- `src/server/application/HotelService.ts` coordinates application use cases and audit logging.
- `src/server/domain/interfaces.ts` defines repository contracts and booking-related domain helpers.
- `src/server/infrastructure/DrizzleHotelRepository.ts` implements persistence and availability/business rules using Drizzle.
- `src/db/schema.ts` defines the PostgreSQL schema; `src/db/index.ts` creates the runtime connection pool.

## Request and authentication flow

1. The client calls `/api/bootstrap` to load the hotel settings, room types, amenities, approved reviews, content pages, and media assets.
2. Public requests use the same-origin API. Sign-in is handled by Firebase Authentication in the browser.
3. `authFetch` obtains a Firebase ID token and sends it as `Authorization: Bearer <token>`.
4. `requireAuth` verifies the token with Firebase Admin and synchronizes the verified identity to the `users` table.
5. `requireRole` checks the database role before staff or management operations proceed.
6. Route handlers validate input with Zod, then call `HotelService` and the repository.

See [API reference](api.md) for routes and access levels, and [Security](../SECURITY.md) for important role-assignment caveats.

## Frontend state and languages

The app uses a shared React context rather than a separate state-management service. The public site supports seven locales (`ar`, `en`, `fr`, `de`, `it`, `es`, `el`); Arabic uses RTL direction. The selected locale and light/dark theme are persisted in browser storage. The hotel catalog, bookings, reviews, inquiries, and account data are server-backed.

## Progressive web app

`vite.config.ts` configures `vite-plugin-pwa`, the install manifest, service-worker precaching, and selected runtime caches. The PWA is generated as part of the Vite build. Development PWA behavior is enabled in the Vite configuration as well.

## External services

- **Firebase Authentication** — Google sign-in in the browser and ID-token verification in the API.
- **PostgreSQL** — Persistent application data accessed through `pg` and Drizzle.
- **Google Maps Platform** — Optional client-side map features, enabled by `VITE_GOOGLE_MAPS_API_KEY`.

The repository also includes `@google/genai` and template variables for Gemini, but the current source does not read `GEMINI_API_KEY` or implement a Gemini request flow.
