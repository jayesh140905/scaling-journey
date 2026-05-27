# Role-Based Access Control (RBAC)

Built on **existing session authentication** (`request.session["user_id"]` → `request.current_user`).

## Role hierarchy

```
SuperAdmin (4) > Project Lead (3) > Developer (2) > Client (1)
```

| Role | Key powers |
|------|------------|
| **SUPERADMIN** | Full access; assign any non-SuperAdmin role; view activity logs |
| **PROJECT_LEAD** | Create projects; assign tasks; manage users except SuperAdmin; assign Developer/Client only |
| **DEVELOPER** | Work on assigned projects; create tasks/subtasks; update statuses; comments |
| **CLIENT** | Read-only: projects, tasks, analytics, dashboard |

**SuperAdmin protection:** cannot be deleted, downgraded, or edited by others via API.

## Backend layout

```
backend/
├── core/
│   ├── permissions.py    # All can_* checks and permissions_payload()
│   ├── rbac.py         # @require_auth, @require_roles, @require_not_client
│   └── middleware.py   # ApiAuthMiddleware (session login)
├── audit/
│   ├── models.py       # ActivityLog
│   └── services.py     # log_activity()
├── users/
│   ├── rbac_views.py   # hierarchy, assign-role, activity list
│   └── auth_views.py   # register → CLIENT only
└── tasks/
    ├── models.py       # Task + Subtask
    └── subtask_views.py
```

## Middleware flow

1. **ApiAuthMiddleware** — sets `request.current_user` for all `/api/*` (except `/api/auth/login`, `/api/auth/register`).
2. **View decorators** — enforce role rules per endpoint.

### Example: protect a view

```python
from core.rbac import require_auth, require_not_client, require_super_admin
from users.models import UserRole

@api_view(["POST"])
@require_auth
@require_not_client
def task_create(request):
    err = check_can_create_task(request.current_user, project)
    if err:
        return err
    ...
```

### Example: role-only route

```python
@api_view(["POST"])
@require_auth
@require_roles(UserRole.SUPERADMIN, UserRole.PROJECT_LEAD)
def project_create(request):
    ...
```

## API endpoints (RBAC)

| Method | URL | Roles |
|--------|-----|-------|
| GET | `/api/auth/permissions/` | Any authenticated |
| GET | `/api/users/hierarchy/` | SuperAdmin, Project Lead |
| POST | `/api/users/assign-role/<id>/` | SuperAdmin, Project Lead |
| GET | `/api/users/activity/` | SuperAdmin, Project Lead |
| POST | `/api/projects/create/` | SuperAdmin, Project Lead |
| POST | `/api/tasks/create/` | Not Client |
| GET | `/api/projects/` | Filtered by membership |

## Seed users

```bash
python manage.py migrate
python manage.py migrate_legacy_roles   # if upgrading old DB
python manage.py seed_rbac_users
```

| Email | Password | Role |
|-------|----------|------|
| superadmin@example.com | demo1234 | SUPERADMIN |
| lead@example.com | demo1234 | PROJECT_LEAD |
| developer@example.com | demo1234 | DEVELOPER |
| client@example.com | demo1234 | CLIENT |

## Frontend

- `client/src/utils/permissions.js` — `can(user, 'canCreateProject')`
- `user.permissions` from login/`/api/auth/me/`
- Sidebar hides Team / Roles for unauthorized roles
- **Roles & access** tab on Team page for leads and SuperAdmin
