# Security notes

[← Back to README](README.md)

This document describes the current application security boundaries and the checks that should be completed before deploying or exposing administrative workflows.

## Identity and authorization

- Browser sign-in uses Firebase Authentication with Google sign-in.
- Protected API routes verify a Firebase ID token in `requireAuth` before loading the corresponding app user.
- Authorization is based on the `users.role` value in PostgreSQL, not a role supplied by the browser.
- The role hierarchy is `GUEST`, `STAFF`, `MANAGER`, and `SUPER_ADMIN`. Staff routes allow staff and higher roles; manager routes allow managers and super admins; user-role and hotel-settings changes are restricted to super admins.
- Guest booking and review reads/mutations use the verified database user ID.

## Critical: initial administrator bootstrap

`src/middleware/auth.ts` currently assigns `SUPER_ADMIN` to the first Firebase identity inserted into an otherwise admin-less `users` table. Later new users receive `GUEST`.

This is a bootstrap convenience, not a production-safe invitation or approval workflow. If public Google sign-in is enabled before the trusted initial administrator signs in, the first person to authenticate may receive super-admin access. Before opening registration, establish the initial administrator through a controlled process and replace or guard this automatic bootstrap behavior.

## Credentials and browser configuration

- Never commit database passwords, Firebase service-account credentials, private keys, or production `.env` files.
- `VITE_` variables are embedded in browser code. Restrict `VITE_GOOGLE_MAPS_API_KEY` by referrer and API; never use a `VITE_` prefix for secrets.
- `firebase-applet-config.json` contains Firebase web-app configuration and a project identifier. It is used by both Firebase SDK initialization paths; do not replace it with a service-account private key.
- The server's Firebase Admin setup depends on Application Default Credentials supplied by the runtime. Provide a narrowly scoped workload identity/service account rather than committing credential files.

## Data and operational safeguards

- The booking lookup endpoint requires both a booking reference and email address. Keep both checks in place and avoid including unnecessary personal information in public responses.
- Request payloads are validated with Zod. Continue validating and bounding any new user-controlled input at the server boundary.
- A small subset of write endpoints uses an in-memory Express rate limiter. It is per-process and does not provide shared limits across multiple instances; use an external/distributed rate limiter if deployment scale requires it.
- The initial database seed includes demo coupons and sample content and is triggered by a catalog read when `room_types` is empty. Review it before first connection to production.
- Confirm database transport protection and least-privilege credentials. The current Drizzle/runtime connection setup does not configure TLS explicitly.

## Reporting a vulnerability

Do not include credentials, tokens, guest personal information, or exploitable details in public issues. Contact the maintainers through a private channel and provide a concise reproduction and impact description.
