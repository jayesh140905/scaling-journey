# Project Management API (Vanilla Django)

Backend for the React + Tailwind frontend. JSON APIs only — no Django REST Framework.

## Quick start

```bash
cd backend
pip install -r requirements.txt
python manage.py makemigrations
python manage.py migrate
python manage.py seed_data
python manage.py runserver
```

API base URL: `http://127.0.0.1:8000`

**Authentication:** Session cookies. Register/login first; then send requests with cookies (`credentials: "include"` in fetch). Demo: `alexsmith@example.com` / `demo1234` after seed.

| Method | URL | Description |
|--------|-----|-------------|
| POST | `/api/auth/register/` | Create account + login |
| POST | `/api/auth/login/` | Login |
| POST | `/api/auth/logout/` | Logout |
| GET | `/api/auth/me/` | Current user |

Admin: `http://127.0.0.1:8000/admin/` (create a superuser with `python manage.py createsuperuser`)

## Response format

All endpoints return JSON:

```json
{
  "success": true,
  "message": "Success",
  "data": { }
}
```

Errors:

```json
{
  "success": false,
  "message": "title is required"
}
```

## Endpoints

| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/` | API index |
| GET | `/api/users/` | List users |
| POST | `/api/users/create/` | Create user |
| GET | `/api/users/<id>/` | User detail |
| POST | `/api/users/update/<id>/` | Update user |
| POST/DELETE | `/api/users/delete/<id>/` | Delete user |
| GET | `/api/projects/` | List projects (`?search=`, `?status=`, `?priority=`) |
| GET | `/api/projects/search/?q=` | Search by title |
| POST | `/api/projects/create/` | Create project |
| GET | `/api/projects/<id>/` | Project detail |
| POST | `/api/projects/update/<id>/` | Update project |
| POST/DELETE | `/api/projects/delete/<id>/` | Delete project |
| GET | `/api/tasks/` | List tasks (`?search=`, `?status=`, `?priority=`, `?assignee=`, `?project=`) |
| GET | `/api/tasks/search/?q=` | Search tasks |
| GET | `/api/tasks/my/?user_id=1` | My tasks (sidebar) |
| GET | `/api/tasks/overdue/` | Overdue tasks |
| POST | `/api/tasks/create/` | Create task |
| GET | `/api/tasks/project/<project_id>/` | Tasks by project |
| GET | `/api/tasks/<id>/` | Task detail |
| POST | `/api/tasks/update/<id>/` | Update task |
| POST | `/api/tasks/status/<id>/` | Update status only |
| POST/DELETE | `/api/tasks/delete/<id>/` | Delete task |
| GET | `/api/comments/task/<task_id>/` | Comments for task |
| POST | `/api/comments/create/` | Add comment |
| GET | `/api/dashboard/stats/` | Dashboard statistics |
| GET | `/api/dashboard/sidebar/?user_id=1` | Sidebar project list + my tasks |

## Sample responses

### GET `/api/dashboard/stats/`

```json
{
  "success": true,
  "message": "Success",
  "data": {
    "total_projects": 2,
    "completed_projects": 0,
    "active_projects": 1,
    "on_hold_projects": 1,
    "total_tasks": 3,
    "in_progress_tasks": 1,
    "todo_tasks": 2,
    "done_tasks": 0,
    "overdue_tasks": 0,
    "team_member_count": 3,
    "my_tasks": 0,
    "recent_tasks": [],
    "recent_projects": []
  }
}
```

### GET `/api/projects/1/`

```json
{
  "success": true,
  "message": "Success",
  "data": {
    "id": 1,
    "title": "LaunchPad CRM",
    "name": "LaunchPad CRM",
    "description": "...",
    "status": "ACTIVE",
    "priority": "HIGH",
    "progress": 65,
    "team_lead": "3",
    "start_date": "2026-04-25",
    "end_date": "2026-08-23",
    "createdAt": "2026-05-25T12:00:00+00:00",
    "members": [],
    "tasks": []
  }
}
```

### POST `/api/tasks/create/`

Request body:

```json
{
  "title": "New feature",
  "description": "Details here",
  "projectId": 1,
  "assigneeId": 1,
  "type": "FEATURE",
  "priority": "HIGH",
  "status": "TODO",
  "due_date": "2026-06-01"
}
```

## React `fetch()` examples

Create `client/src/api/client.js`:

```javascript
const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || "Request failed");
  return json.data;
}

export const getProjects = () => apiRequest("/api/projects/");
export const getProject = (id) => apiRequest(`/api/projects/${id}/`);
export const createProject = (body) =>
  apiRequest("/api/projects/create/", { method: "POST", body: JSON.stringify(body) });
export const updateProject = (id, body) =>
  apiRequest(`/api/projects/update/${id}/`, { method: "POST", body: JSON.stringify(body) });
export const deleteProject = (id) =>
  apiRequest(`/api/projects/delete/${id}/`, { method: "POST" });

export const getTasksByProject = (projectId) =>
  apiRequest(`/api/tasks/project/${projectId}/`);
export const createTask = (body) =>
  apiRequest("/api/tasks/create/", { method: "POST", body: JSON.stringify(body) });
export const updateTaskStatus = (id, status) =>
  apiRequest(`/api/tasks/status/${id}/`, {
    method: "POST",
    body: JSON.stringify({ status }),
  });

export const getComments = (taskId) => apiRequest(`/api/comments/task/${taskId}/`);
export const createComment = (body) =>
  apiRequest("/api/comments/create/", { method: "POST", body: JSON.stringify(body) });

export const getDashboardStats = (userId) =>
  apiRequest(userId ? `/api/dashboard/stats/?user_id=${userId}` : "/api/dashboard/stats/");
export const getUsers = () => apiRequest("/api/users/");
export const getMyTasks = (userId) => apiRequest(`/api/tasks/my/?user_id=${userId}`);
```

Usage in a component:

```javascript
import { useEffect, useState } from "react";
import { getDashboardStats, getProjects } from "../api/client";

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    getDashboardStats(1).then(setStats);
    getProjects().then(setProjects);
  }, []);

  // ...
}
```

Add to `client/.env`:

```
VITE_API_URL=http://127.0.0.1:8000
```

## Project layout

```
backend/
├── config/          # settings, root urls
├── core/            # shared JSON helpers
├── users/
├── projects/
├── tasks/
├── comments/
├── dashboard/
├── manage.py
└── db.sqlite3       # after migrate
```
