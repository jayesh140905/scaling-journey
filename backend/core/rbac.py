"""
RBAC decorators for API views. Use on top of existing session auth (ApiAuthMiddleware).

Example:
    @api_view(["POST"])
    @require_auth
    @require_roles(UserRole.SUPERADMIN, UserRole.PROJECT_LEAD)
    def project_create(request):
        ...
"""

from functools import wraps

from core.permissions import (
    can_access_project,
    can_assign_role,
    can_create_project,
    can_create_task,
    can_create_users,
    can_delete_project,
    can_edit_project,
    can_edit_task,
    can_manage_hierarchy,
    can_manage_user,
    can_view_activity_logs,
    is_super_admin,
)
from core.utils import json_error
from projects.models import Project
from tasks.models import Task
from users.models import User, UserRole


def _current_user(request) -> User | None:
    return getattr(request, "current_user", None)


def require_auth(view_func):
    """Ensure request.current_user is set (middleware should already do this)."""

    @wraps(view_func)
    def wrapped(request, *args, **kwargs):
        user = _current_user(request)
        if not user:
            return json_error("Authentication required", status=401)
        return view_func(request, *args, **kwargs)

    return wrapped


def require_roles(*roles):
    """Allow only users whose role is in the given list."""

    def decorator(view_func):
        @wraps(view_func)
        def wrapped(request, *args, **kwargs):
            user = _current_user(request)
            if not user:
                return json_error("Authentication required", status=401)
            if user.role not in roles:
                return json_error(
                    f"This action requires one of: {', '.join(roles)}",
                    status=403,
                )
            return view_func(request, *args, **kwargs)

        return wrapped

    return decorator


def require_super_admin(view_func):
    return require_roles(UserRole.SUPERADMIN)(view_func)


def require_project_lead_or_above(view_func):
    return require_roles(UserRole.SUPERADMIN, UserRole.PROJECT_LEAD)(view_func)


def require_not_client(view_func):
    """Block read-only Client role from write endpoints."""

    @wraps(view_func)
    def wrapped(request, *args, **kwargs):
        user = _current_user(request)
        if user and user.role == UserRole.CLIENT:
            return json_error("Clients have read-only access", status=403)
        return view_func(request, *args, **kwargs)

    return wrapped


def require_project_access(view_func):
    """View must receive project_id; checks can_access_project."""

    @wraps(view_func)
    def wrapped(request, project_id, *args, **kwargs):
        user = _current_user(request)
        project = Project.objects.filter(pk=project_id).first()
        if not project:
            return json_error("Project not found", status=404)
        if not can_access_project(user, project):
            return json_error("You do not have access to this project", status=403)
        request.project = project
        return view_func(request, project_id, *args, **kwargs)

    return wrapped


def check_can_create_project(user):
    if not can_create_project(user):
        return json_error("Only SuperAdmin and Project Lead can create projects", status=403)
    return None


def check_can_edit_project(user, project):
    if not can_edit_project(user, project):
        return json_error("You cannot modify this project", status=403)
    return None


def check_can_delete_project(user, project):
    if not can_delete_project(user, project):
        return json_error("You cannot delete this project", status=403)
    return None


def check_can_create_task(user, project):
    if not can_create_task(user, project):
        return json_error("You cannot create tasks in this project", status=403)
    return None


def check_can_edit_task(user, task):
    if not can_edit_task(user, task):
        return json_error("You cannot modify this task", status=403)
    return None


def check_can_manage_user(actor, target):
    if not can_manage_user(actor, target):
        return json_error("You cannot manage this user", status=403)
    return None


def check_can_assign_role(actor, target, new_role):
    if not can_assign_role(actor, target, new_role):
        return json_error("You are not allowed to assign this role", status=403)
    return None


def check_hierarchy_access(user):
    if not can_manage_hierarchy(user):
        return json_error("Insufficient permissions for hierarchy management", status=403)
    return None


def check_activity_access(user):
    if not can_view_activity_logs(user):
        return json_error("Insufficient permissions to view activity logs", status=403)
    return None


def check_can_create_users(user):
    if not can_create_users(user):
        return json_error("You cannot create users", status=403)
    return None
