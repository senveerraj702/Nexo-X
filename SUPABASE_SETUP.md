# NEXO X — Enquiry Management Setup (Supabase + Express + Resend)

All secret keys stay strictly on the server (`server/.env` or Render environment variables) — **never** in Vite `VITE_*` frontend variables.

## 1. Create the Supabase Table & Enable RLS

1. Open your Supabase project → **SQL Editor**.
2. Paste and run [`supabase/schema.sql`](./supabase/schema.sql).
   - Creates `public.enquiries` with columns: `id`, `name`, `company`, `email`, `phone`, `service`, `budget`, `timeline`, `description`, `status` (`New`, `Contacted`, `In Progress`, `Completed`), `notification_sent`, `notification_error`, `idempotency_key`, `created_at`, `updated_at`.
   - Enables **Row Level Security** and revokes all direct access from `anon` and `authenticated` browser roles.

## 2. Configure Server Environment (`server/.env`)

Copy `server/.env.example` to `server/.env` and fill in:

```env
PORT=4000
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

RESEND_API_KEY=re_your_resend_api_key
EMAIL_FROM=NEXO X <onboarding@resend.dev>
NOTIFICATION_TO=senveerraj702@gmail.com

ADMIN_PASSWORD=choose_a_strong_unique_password
SESSION_SECRET=generate_at_least_32_random_characters
```

- Generate a strong `SESSION_SECRET` with:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- For production email delivery via **Resend**, verify a sending domain and update `EMAIL_FROM` (e.g., `NEXO X <enquiries@yourdomain.com>`).

## 3. Run Locally

```bash
# Terminal 1 — Backend API (http://localhost:4000)
cd server
npm start

# Terminal 2 — Frontend (http://localhost:5173, proxies /api -> :4000)
npm run dev
```

- Public site & enquiry form: `http://localhost:5173/#contact`
- Password-protected Admin Dashboard: `http://localhost:5173/admin.html`
- Health check (boolean flags only, zero secrets): `http://localhost:4000/api/health`

## 4. Deploy to Render + Vercel

- **Backend (Render):** Root directory `server`, build command `npm install`, start command `npm start`. Set all env vars from step 2, with `NODE_ENV=production` and `ALLOWED_ORIGINS=https://your-vercel-domain.com`.
- **Frontend (Vercel):** Set `VITE_API_BASE=https://your-render-service.onrender.com` (never put Supabase or Resend keys in Vercel).

