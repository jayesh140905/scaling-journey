# Project Management App

Full-stack project management application: **React + Tailwind** frontend and **Vanilla Django** JSON API backend with **SQLite** persistence.

---

## Architecture overview

```
┌─────────────────┐     HTTP (JSON)      ┌─────────────────┐     Django ORM     ┌──────────────┐
│  React (Vite)   │  ───────────────►  │  Django API     │  ───────────────►  │  SQLite DB   │
│  localhost:5173 │  ◄───────────────  │  localhost:8000 │                    │  db.sqlite3  │
└─────────────────┘                    └─────────────────┘                    └──────────────┘
```

### Request flow

1. User opens the website in the browser → **Vite dev server** serves the React app (`client/`).
2. React pages/components call the API (via `fetch` or `client/src/api/client.js`).
3. Django **function-based views** handle routes under `/api/...`, read/write data with the **ORM**.
4. Data is stored in **`backend/db.sqlite3`** (users, projects, tasks, comments).

### Backend apps

| App | Responsibility |
|-----|----------------|
| `users` | Team members (name, email, role, avatar) |
| `projects` | Projects + team membership (M2M) |
| `tasks` | Tasks linked to project and assignee |
| `comments` | Comments on tasks |
| `dashboard` | Stats and sidebar summary APIs |

Detailed API list: [`backend/API_README.md`](backend/API_README.md)

### Production deploy (Vercel + API)

- **Frontend:** deploy the `client/` folder to [Vercel](https://vercel.com) (`client/vercel.json` included).
- **Backend:** host Django on [Render](https://render.com) (or similar) using `render.yaml` — Vercel is not suitable for SQLite/Django.

Full steps: **[DEPLOY.md](DEPLOY.md)**

---

## Prerequisites

- **Python 3.10+**
- **Node.js 18+** and **npm**
- (Optional) [DB Browser for SQLite](https://sqlitebrowser.org/) to inspect the database visually

---

## Project structure

```
Django_Backend/
├── client/                 # React frontend (Vite)
│   ├── src/
│   │   ├── api/client.js   # API helper (fetch wrappers)
│   │   ├── pages/          # Dashboard, Projects, Team, etc.
│   │   └── assets/         # Dummy data (used until API is wired in UI)
│   └── package.json
│
└── backend/                # Django API
    ├── config/             # settings.py, urls.py
    ├── users/
    ├── projects/
    ├── tasks/
    ├── comments/
    ├── dashboard/
    ├── db.sqlite3          # Created after migrate
    ├── manage.py
    └── API_README.md
```

---

## How to run the full application

Run **backend** and **frontend** in two terminals.

### 1. Backend (Django API)

```bash
cd backend
pip install -r requirements.txt
python manage.py makemigrations
python manage.py migrate
python manage.py seed_data          # optional sample data
python manage.py runserver
```

| Service | URL |
|---------|-----|
| API root | http://127.0.0.1:8000/api/ |
| Admin panel | http://127.0.0.1:8000/admin/ |

Create an admin user (first time only):

```bash
python manage.py createsuperuser
```

### 2. Frontend (React)

```bash
cd client
npm install
```

Create `client/.env`:

```env
# Empty = use Vite dev proxy (required for login session cookies)
VITE_API_URL=
```

Restart `npm run dev` after changing `.env`. The Vite proxy forwards `/api` to Django on port 8000.

Start the dev server:

```bash
npm run dev
```

| Service | URL |
|---------|-----|
| Website | http://localhost:5173 |
| Login | http://localhost:5173/login |

### 3. Authentication

The app uses **session-based login** (Django sessions + HTTP cookies). All `/api/*` routes require login except register/login.

**Register:** http://localhost:5173/register  
**Sign in:** http://localhost:5173/login  

**Demo accounts** (after `seed_data` or `set_demo_passwords`):

| Email | Password |
|-------|----------|
| alexsmith@example.com | demo1234 |
| johnwarrel@example.com | demo1234 |
| oliverwatts@example.com | demo1234 |

```bash
# If users exist but have no password (older DB):
cd backend
python manage.py set_demo_passwords
```

Auth API endpoints:

- `POST /api/auth/register/` — `{ name, email, password }`
- `POST /api/auth/login/` — `{ email, password }`
- `POST /api/auth/logout/`
- `GET /api/auth/me/` — current user (requires session)

Frontend sends cookies automatically (`credentials: "include"` in `client/src/api/client.js`).

### 4. Role-based access control (RBAC)

Four roles: **SuperAdmin**, **Project Lead**, **Developer**, **Client** (read-only).

```bash
python manage.py seed_rbac_users
```

Full rules, middleware examples, and API matrix: [`backend/RBAC.md`](backend/RBAC.md)

| Email | Password | Role |
|-------|----------|------|
| superadmin@example.com | demo1234 | SuperAdmin |
| lead@example.com | demo1234 | Project Lead |
| developer@example.com | demo1234 | Developer |
| client@example.com | demo1234 | Client |

### 5. Connect frontend to backend

- CORS is enabled in Django for `http://localhost:5173`.
- Use helpers in `client/src/api/client.js` for API calls.
- **Note:** Some UI still uses mock data from `client/src/assets/assets.js` and Redux (`workspaceSlice.js`). Dashboard/stats from the API work once components call the API instead of dummy data.

---

## Database

### Where data is stored

- **Engine:** SQLite
- **File:** `backend/db.sqlite3` (created after `python manage.py migrate`)

### What tables exist

Django creates tables from models, including:

- `users_user` — team members
- `projects_project`, `projects_projectmember` — projects and members
- `tasks_task` — tasks
- `comments_comment` — task comments
- Plus Django built-in tables (admin, sessions, auth)

### How to access the database

#### Option A — Django Admin (recommended)

1. Run `python manage.py createsuperuser`
2. Start the server: `python manage.py runserver`
3. Open http://127.0.0.1:8000/admin/
4. Log in and browse/edit Users, Projects, Tasks, Comments

#### Option B — Django shell

```bash
cd backend
python manage.py shell
```

Example:

```python
from users.models import User
from projects.models import Project
User.objects.all()
Project.objects.count()
```

#### Option C — GUI tool (DB Browser for SQLite)

1. Install [DB Browser for SQLite](https://sqlitebrowser.org/)
2. Open file: `backend/db.sqlite3`
3. Browse tables and run SQL (read-only while Django is writing is safest; stop the server for heavy edits)

#### Option D — SQLite CLI

```bash
cd backend
sqlite3 db.sqlite3
.tables
SELECT * FROM users_user;
.quit
```

### Reset database

```bash
cd backend
# Stop the server first
del db.sqlite3          # Windows
# rm db.sqlite3         # macOS/Linux
python manage.py migrate
python manage.py seed_data
```

---

## API quick reference

Base URL: `http://127.0.0.1:8000`

| Area | Examples |
|------|----------|
| Projects | `GET /api/projects/`, `POST /api/projects/create/` |
| Tasks | `GET /api/tasks/`, `GET /api/tasks/project/1/` |
| Users | `GET /api/users/`, `POST /api/users/create/` |
| Comments | `GET /api/comments/task/1/`, `POST /api/comments/create/` |
| Dashboard | `GET /api/dashboard/stats/` |

All responses use:

```json
{ "success": true, "message": "Success", "data": { } }
```

See [`backend/API_README.md`](backend/API_README.md) for full endpoints and React `fetch` examples.

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| CORS errors in browser | Backend running on `:8000`; `VITE_API_URL` set; CORS origins include `localhost:5173` |
| `db.sqlite3` not found | Run `python manage.py migrate` from `backend/` |
| Empty API lists | Run `python manage.py seed_data` or create data via admin/API |
| Port in use | `runserver 8001` or change Vite port in `vite.config.js` |

---

## Tech stack summary

| Layer | Stack |
|-------|--------|
| Frontend | React 19, Vite, Tailwind CSS, Redux Toolkit, React Router |
| Backend | Django 5+, function views, `JsonResponse`, django-cors-headers |
| Database | SQLite (`db.sqlite3`) |
| Auth | Session cookies (login / register / logout) |

---

## License

See [`client/LICENSE.md`](client/LICENSE.md) (frontend template license).
