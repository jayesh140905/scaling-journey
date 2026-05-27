# Deploying to Vercel (frontend) + API host

This app has two parts:

| Part | Best host | Why |
|------|-----------|-----|
| **React** (`client/`) | **Vercel** | Static Vite build, fast CDN |
| **Django API** (`backend/`) | **Render**, Railway, Fly.io, etc. | SQLite does not work on Vercel; Django needs a real server + Postgres |

You deploy **both**: Vercel for the UI, Render (or similar) for the API.

---

## 1. Deploy Django API (Render — recommended)

1. Push this repo to GitHub.
2. Go to [Render Dashboard](https://dashboard.render.com) → **New** → **Blueprint** → connect the repo.
3. Render reads `render.yaml` and creates:
   - PostgreSQL database `pm-db`
   - Web service `pm-django-api`
4. After the first deploy, set **Environment** on the web service:
   - `ALLOWED_HOSTS` = `pm-django-api.onrender.com` (your actual Render hostname)
   - `CORS_ALLOWED_ORIGINS` = `https://YOUR-APP.vercel.app` (your Vercel URL, no trailing slash)
5. Optional one-time seed (Shell on Render):
   ```bash
   RUN_SEED=1 ./build.sh
   ```
   Or: `python manage.py seed_rbac_users`

Copy the API URL, e.g. `https://pm-django-api.onrender.com`.

**Manual Render (without Blueprint):**

- Root directory: `backend`
- Build: `./build.sh`
- Start: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`
- Add Postgres and set `DATABASE_URL`, `DJANGO_SECRET_KEY`, `DEBUG=false`, `SESSION_COOKIE_CROSS_SITE=true`, plus `ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS` as above.

---

## 2. Deploy React app to Vercel

### Option A — Vercel CLI

```bash
cd client
npm install -g vercel
vercel login
vercel
```

Follow prompts. Set **Root Directory** to `client` if deploying from the monorepo root.

### Option B — Vercel Dashboard

1. [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repo.
2. **Root Directory**: `client`
3. Framework: **Vite** (auto-detected from `vercel.json`)
4. **Environment variables** (Production):

   | Name | Value |
   |------|--------|
   | `VITE_API_URL` | `https://pm-django-api.onrender.com` (your Render API URL, no trailing slash) |

5. Deploy.

`client/vercel.json` already configures SPA routing (all routes → `index.html` for React Router).

---

## 3. Wire frontend ↔ API

1. On **Render**, set `CORS_ALLOWED_ORIGINS` to your exact Vercel URL(s), e.g.:
   - `https://project-management-xyz.vercel.app`
   - Add preview URLs if needed: `https://*.vercel.app` is **not** supported by django-cors-headers; list each origin.
2. On **Vercel**, set `VITE_API_URL` to the Render API origin.
3. Redeploy both after changing env vars.

Login uses **session cookies** across domains (`SESSION_COOKIE_CROSS_SITE=true` on the API).

---

## 4. Verify

1. Open your Vercel URL → Landing → **Sign in**.
2. Demo user (after seed): `lead@example.com` / `demo1234`
3. If login fails, check browser DevTools → Network: API calls should go to `VITE_API_URL`, not `localhost`.

---

## Local dev (unchanged)

```bash
# Terminal 1 — only requirements.txt needed for runserver
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_rbac_users
python manage.py runserver

# Terminal 2
cd client
# .env: VITE_API_URL=   (empty — uses Vite proxy)
npm run dev
```

### Vercel frontend + local Django API

Recommended for daily dev: keep using **Vite** (`localhost:5173`) with an empty `VITE_API_URL` (proxy to `:8000`).

To point the **deployed Vercel app** at your **local** API:

1. Expose Django with a tunnel (e.g. ngrok) **or** accept cookie limits (browsers require `Secure` for `SameSite=None`).
2. Set `FRONTEND_URL=https://your-app.vercel.app` in `backend/.env`.
3. On Vercel, set `VITE_API_URL` to your public API URL (ngrok URL or production API).

`settings.py` allows `https://*.vercel.app` via `CORS_ALLOWED_ORIGIN_REGEXES` by default.

---

## Why not Django on Vercel?

Vercel serverless is a poor fit for this project:

- Persistent **SQLite** file is not available
- Long-running **Django** + sessions + ORM are better on a web service (Render/Railway)
- The React app is what Vercel excels at

If you only deploy `client/` to Vercel without an API host, the UI will load but **login and data will not work**.
