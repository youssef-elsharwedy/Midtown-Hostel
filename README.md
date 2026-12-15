<div align="center">

# Midtown Suites Cairo

### A multilingual hotel booking and guest-operations platform

A boutique-hotel experience for discovering rooms, planning a stay, managing reservations, and operating the property from one application.

[Architecture](docs/architecture.md) · [Setup & configuration](docs/configuration.md) · [API reference](docs/api.md) · [Data model](docs/data-model.md) · [Operations](docs/operations.md) · [Security](SECURITY.md)

</div>

---

## At a glance

| | |
| --- | --- |
| **Web** | React 19 · TypeScript · Vite 8 · Tailwind CSS 4 |
| **API** | Express · Zod validation · Drizzle ORM |
| **Data** | PostgreSQL |
| **Identity** | Firebase Authentication (Google sign-in) |
| **Experience** | Arabic-first RTL · seven locales · installable PWA |

Midtown Suites Cairo combines a public hotel site with guest and staff workflows. The React application is served alongside a same-origin Express API; PostgreSQL stores hotel inventory and operational records.

## What it does

- **Explore and book** — Browse room types, compare availability, validate a coupon, and submit a reservation.
- **Guest portal** — Find reservations, update booking details and requests, manage a profile, and submit reviews.
- **Hotel operations** — Staff can manage reservations, room status, inquiries, and reviews. Managers and administrators have additional controls for rates, content, users, and property settings.
- **Multilingual public site** — Arabic, English, French, German, Italian, Spanish, and Greek, with right-to-left layout for Arabic.
- **PWA and maps** — Installable app behavior, offline status UI, and optional Google Maps features.

## Get started

### Requirements

- [Bun](https://bun.sh/) for dependency installation and project scripts
- PostgreSQL for API-backed hotel data
- A Firebase project configured for Google Authentication
- A Google Maps API key only if interactive map features are needed

### Install and run

```bash
bun install
bun run dev
```

The development server defaults to `http://localhost:3000`. The frontend and API are served by the same Express process; set `PORT` to change the listening port.

Create a local `.env` file (or use the environment-variable settings of your hosting platform) and provide the values described in [Configuration](docs/configuration.md). The checked-in `.env.example` contains template placeholders, not working credentials. `firebase-applet-config.json` contains the Firebase web-app configuration used by the client and Firebase Admin project ID; use the Firebase project intended for this application.

> **First-run database behavior:** the first catalog request seeds initial hotel settings, rooms, sample content, reviews, and demo coupon codes when the `room_types` table is empty. Review [Operations](docs/operations.md) before using a production database.

## Common scripts

| Command | Purpose |
| --- | --- |
| `bun run dev` | Start Express with Vite middleware for local development. |
| `bun run lint` | Run TypeScript type-checking (`tsc --noEmit`). |
| `bun run build` | Build the frontend into `dist/`. |
| `NODE_ENV=production bun run start` | Start Express serving `dist/` and the `/api` routes. |
| `bun run preview` | Preview the Vite build only; it does not start the Express API. |

Production database migrations are a separate step. See [Operations](docs/operations.md) for the Drizzle configuration and deployment checklist.

## Project map

```text
.
├── server.ts                       # Express server and Vite/production serving mode
├── vite.config.ts                  # Vite, Tailwind, PWA, and preview-host configuration
├── src/
│   ├── App.tsx                     # Public, guest, and admin application shell
│   ├── components/                 # Public pages, portals, and shared UI
│   ├── contexts/AppContext.tsx     # Locale, authentication, and shared catalog state
│   ├── db/                         # PostgreSQL connection, Drizzle schema, migration config
│   ├── middleware/auth.ts          # Firebase token verification and role checks
│   └── server/
│       ├── application/            # Hotel use cases
│       ├── domain/                 # Repository contracts and domain types
│       ├── infrastructure/         # Drizzle repository and first-run seed data
│       └── presentation/           # Express API routes and request validation
└── docs/                           # Architecture, API, data, setup, and operations docs
```

## Documentation

- [Architecture](docs/architecture.md) — Runtime, frontend/API boundaries, and request flow.
- [Configuration](docs/configuration.md) — Environment variables, Firebase, maps, and local setup.
- [API reference](docs/api.md) — Public, guest, and admin routes and access levels.
- [Data model](docs/data-model.md) — PostgreSQL tables and relationships.
- [Operations](docs/operations.md) — Migrations, seed behavior, build, and deployment checklist.
- [Security](SECURITY.md) — Identity, roles, secrets, and production cautions.

## Contributing

Keep application behavior in the existing layers: UI components call the API, route handlers validate requests and enforce access, application services coordinate use cases, and the repository owns persistence. Update the relevant documentation when routes, environment variables, roles, or schema behavior change.
