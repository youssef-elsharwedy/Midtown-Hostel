# Setup & configuration

[← Back to README](../README.md)

## Local development

```bash
bun install
bun run dev
```

The default port is `3000`; the Express process serves the frontend and the API together. Set `PORT` to use another port. The app reads `.env` through `dotenv` on the server, and Vite exposes variables prefixed with `VITE_` to browser code. Do not put secrets in `VITE_` variables.

The checked-in `.env.example` uses placeholder values. It is an AI Studio-oriented template and does **not** list every variable used by the current server. Create local values from the table below and keep real `.env` files out of version control.

## Variables used by the application

| Variable | Required for | Notes |
| --- | --- | --- |
| `SQL_HOST` | API database access and Drizzle migrations | PostgreSQL host. |
| `SQL_DB_NAME` | API database access and Drizzle migrations | Database name. |
| `SQL_USER` | API database access | Runtime database user. |
| `SQL_PASSWORD` | API database access | Runtime database password. |
| `SQL_ADMIN_USER` | Drizzle migration tooling | Administrative/migration user; not used by the runtime pool. |
| `SQL_ADMIN_PASSWORD` | Drizzle migration tooling | Administrative/migration password. |
| `VITE_GOOGLE_MAPS_API_KEY` | Interactive Google Maps features | Optional for the rest of the app. It is bundled into browser code, so restrict it by API and allowed referrer. |
| `PORT` | Server listening port | Optional; defaults to `3000`. |
| `NODE_ENV` | Server mode selection | Set to `production` when serving the built `dist/` directory. |

The current source does not read the `APP_URL` or `GEMINI_API_KEY` placeholders shown in `.env.example`. Configure them only if a future implementation uses them; they are not prerequisites for this app as it stands.

## Firebase Authentication

The client and Firebase Admin SDK use `firebase-applet-config.json` to select the Firebase project. It contains web-app configuration and the project ID; it is not a service-account private key. Configure Google as a sign-in provider in the matching Firebase project and register the app's local and production domains in Firebase Authentication's authorized domains.

The server initializes Firebase Admin with the project ID and relies on the runtime's Google Application Default Credentials (ADC) to verify ID tokens. Give the deployed server a workload identity/service account with permission to verify Firebase Authentication tokens. Do not commit service-account JSON or private credentials.

## PostgreSQL

The application connects through `pg` and Drizzle. Set the four runtime variables (`SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`) before running API-backed features. Migrations use the two `SQL_ADMIN_*` variables as well. See [Operations](operations.md) for schema migration commands and the connection behavior to account for when deploying.

## Optional maps

Without `VITE_GOOGLE_MAPS_API_KEY`, the app remains usable and the map component displays its unavailable/configuration state. Use a key restricted to the exact website origins and only the Google Maps APIs the app needs. Because `VITE_` values are public, never place database passwords, Firebase service credentials, or other secrets in this variable.
