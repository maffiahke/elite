<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/537571e6-386a-447e-b03f-0d5a830a8992

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

---

## Deploy to Vercel

The site ships as a Vite SPA plus one serverless Express function (`api/index.ts`) that serves every `/api/*` route — M-Pesa STK rails, admin API, and the Messages-app feed (`/api/messages`) included.

### 1. Prerequisites

- A [Neon](https://neon.tech) Postgres database (required — the local JSON file store does not persist on serverless)
- A Vercel account with the Vercel CLI (`npm i -g vercel`) or the repo pushed to GitHub

### 2. Deploy

```bash
vercel login
vercel          # preview
vercel --prod   # production
```

The build (`npm run build` → `dist/`) and routing are pre-configured in `vercel.json`.

### 3. Environment variables

Set these in Vercel → Project → Settings → Environment Variables:

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | **Yes** | Neon Postgres connection string — the source of truth on serverless |
| `APP_URL` | Recommended | Your deployment URL (e.g. `https://your-app.vercel.app`) — used as the default M-Pesa callback base |
| `DARAJA_CONSUMER_KEY` / `DARAJA_CONSUMER_SECRET` / `DARAJA_PASSKEY` / `DARAJA_SHORTCODE_BUYGOODS` | For M-Pesa deposits | Daraja credentials (can also be set in Admin → Payment Methods) |
| `DARAJA_ENV` | Optional | `sandbox` (default) or `production` |
| `NOWPAYMENTS_API_KEY` | For crypto | NowPayments API key (or set in Admin → Payment Methods) |
| `FIREBASE_SERVICE_ACCOUNT` | Optional | Service-account JSON (raw/base64) for instant withdrawal push — preferred: upload it in Admin → Payment Methods → Messages App Push |
| `RESEND_API_KEY` / `SMTP_*` / `EMAIL_FROM` | Optional | Email fallbacks (or set in Admin → Email Notifications) |

Everything admin-configurable (gateway creds, FCM key, email config) is stored in Neon, so redeploys never lose it.

### 4. After the first deploy

1. Open `https://your-app.vercel.app/admin`, log in with `admin` / `admin123`, and **change the credentials** in the Admin Account tab.
2. Set your Daraja callback URL to `https://your-app.vercel.app/api/mpesa-callback` (Safaricom requires a public https URL — exactly what Vercel gives you).
3. In the Messages app, set the site URL to your deployment (e.g. `https://your-app.vercel.app`) — withdrawal receipts then land in the MPESA / Crypto threads instantly.

> Note: without `DATABASE_URL` the server runs on an ephemeral in-memory store — fine for local preview, **never** for production.

### 5. Admin console (separate deployment)

The admin console is **not** part of the public site bundle — it lives in
[`admin/`](admin) and deploys as its own Vercel project:

```bash
# In the Vercel dashboard: Add New… → Project → import maffiahke/elite
#   Root Directory: admin
#   (framework + build settings are read from admin/vercel.json)
```

The admin project proxies `/api/*` to the main site (`elite-fx.vercel.app` —
edit the URL in `admin/vercel.json` if your domain differs), so no CORS setup
is needed. Only the `admin/` folder's build is deployed there; the trading
site bundle contains zero admin code. Optionally protect it further with
Vercel Deployment Protection (Pro) or keep the URL private.
