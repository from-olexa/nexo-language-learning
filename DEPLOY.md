# Deploy to Railway

Nexo runs as one Node service on Railway. It serves the built app (`dist/`) and the API (`/api/*`),
and stores each user's data in a PostgreSQL database. Users sign in with Google.

## What you need

- A Railway project with two services:
  1. **nexo-language-learning** (this repository, deployed from GitHub)
  2. **PostgreSQL** (Railway: *New → Database → PostgreSQL*)
- A Google OAuth client (see below).

## 1. Google OAuth client

Google Cloud Console → **APIs & Services → OAuth consent screen**
- User type: **External**. Fill in the app name and your email.
- While the app is in *Testing*, only the users listed under **Test users** can sign in. Add the Google accounts that should have access, or publish the app.

Google Cloud Console → **APIs & Services → Credentials → Create credentials → OAuth client ID**
- Application type: **Web application**
- **Authorized redirect URIs** (add both):
  - `https://<your-railway-domain>/api/auth/google/callback`
  - `http://localhost:5173/api/auth/google/callback` (local development)

Copy the **Client ID** and **Client secret**.

## 2. Railway variables

Service **nexo-language-learning → Variables**:

| Variable | Value |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (reference to the PostgreSQL service) |
| `SESSION_SECRET` | a long random string, e.g. output of `openssl rand -hex 32` |
| `GOOGLE_CLIENT_ID` | from step 1 |
| `GOOGLE_CLIENT_SECRET` | from step 1 |
| `PUBLIC_URL` | `https://<your-railway-domain>` (no trailing slash) |

Then **Settings → Networking → Generate Domain** and make sure `PUBLIC_URL` matches that domain exactly.

Railway builds with `npm ci && npm run build` and starts with `npm start` (`node server/index.js`).
The schema (two tables plus the session table) is created automatically on first start.

## Local development

```bash
cp .env.example .env          # fill in DATABASE_URL, SESSION_SECRET, GOOGLE_* values
npm ci
npm run dev:server            # API on http://localhost:3000
npm run dev                   # app on http://localhost:5173 (proxies /api to the server)
```

For a production-like check: `npm run build && npm start` and open the port shown in the log (default 3000).

## How data is stored

- Each browser keeps a local copy of the data (IndexedDB) so the app works offline.
- Every change is written to a local outbox and sent to the server when a connection is available.
- On first sign-in in a browser, local data is uploaded and merged with the account.
- On later sign-ins, the account data replaces the local copy.
- On sign-out, unsent changes are sent first, then the local copy is cleared. The account keeps the data.
- AI API keys are never sent to the server; they stay in the browser.

## Notes

- The app is hash-routed (`#today`, `#vocab`, ...), so no server-side rewrites are needed.
- The `canvas` package is a dev dependency used only by `scripts/generate-icons.cjs`. If the Railway build fails while installing it, remove it with `npm uninstall canvas`.
