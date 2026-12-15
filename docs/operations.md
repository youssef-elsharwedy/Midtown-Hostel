# Operations

[← Back to README](../README.md)

## Local workflow

```bash
bun install
bun run dev
```

The Express server defaults to port `3000`. Set `PORT` to change it. Run `bun run lint` for the repository's TypeScript check and `bun run build` to compile the frontend.

## Database migrations

The app expects the PostgreSQL schema to exist before database-backed routes are used. Schema changes are not automatically applied at startup. The Drizzle Kit configuration is `src/db/drizzle.config.ts` and requires `SQL_HOST`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, and `SQL_ADMIN_PASSWORD`.

Generate and inspect a migration, then apply it to the target database:

```bash
bunx drizzle-kit generate --config=src/db/drizzle.config.ts
bunx drizzle-kit migrate --config=src/db/drizzle.config.ts
```

Commit the reviewed migration files with the schema change. The project does not currently define dedicated migration scripts in `package.json`. Run migration commands with the intended environment explicitly selected; do not point local development at production by accident.

> The migration configuration and the runtime `pg` pool currently set no TLS/SSL option (`ssl: false` in the migration config). Confirm your database network is appropriately protected and adapt the connection settings if your provider requires TLS before production use.

## First-run seed behavior

When a catalog read finds no rows in `room_types`, `DrizzleHotelRepository.ensureSeeded()` inserts initial hotel settings, amenities, room types and units, coupons, a seasonal rate, reviews, content pages, and media assets. This happens on a request path, not through a separate seed command.

The seed includes demo coupon codes `CAIRO15` and `WELCOME20`, sample reviews, and example hotel content. Do not treat these as approved production offers or copy demo records into a live database. Review and replace seed content before first connecting a production database. The schema must already be migrated; seeding does not create tables.

## Production runtime

The production branch in `server.ts` serves the Vite output from `dist/` and serves API routes from the same Express process. A typical build/start sequence is:

```bash
bun run build
NODE_ENV=production bun run start
```

Configure `PORT`, PostgreSQL credentials, Firebase Admin runtime identity, and any optional Maps key in the hosting platform. The hosting environment must support a long-running Node-compatible server process. `bun run preview` launches Vite's static preview server; it does not run the Express API and is not the production application server.

## Release checklist

- Apply the reviewed schema migration before deploying code that depends on it.
- Confirm the runtime database identity has only the database privileges it needs.
- Configure Firebase Google sign-in and authorized domains; verify server-side Firebase Admin credentials.
- Restrict the Google Maps browser key to expected referrers and APIs.
- Review seed data and replace the first-user role bootstrap behavior before enabling public registrations (see [Security](../SECURITY.md)).
- Set `NODE_ENV=production` and a platform-provided `PORT`.
- Smoke-test `/api/health`, `/api/bootstrap`, sign-in, and one protected workflow in the deployed environment.
