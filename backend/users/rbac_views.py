from django.shortcuts import get_object_or_404

from audit.services import activity_to_dict, log_activity
from audit.models import ActivityLog
from core.permissions import (
    PROJECT_LEAD_ASSIGNABLE_ROLES,
    SUPERADMIN_ASSIGNABLE_ROLES,
    can_assign_role,
    can_manage_user,
    is_super_admin,
    permissions_payload,
)
from core.rbac import (
    check_can_assign_role,
    check_can_manage_user,
    check_can_create_users,
    check_activity_access,
    check_hierarchy_access,
    require_auth,
    require_roles,
)
from core.utils import api_view, json_error, json_success, parse_int, parse_json_body
from users.models import User, UserRole
from users.serializers import user_to_dict


@api_view(["GET"])
@require_auth
def permissions_view(request):
    """Current user permission flags for the frontend."""
    return json_success(permissions_payload(request.current_user))


@api_view(["GET"])
@require_auth
def hierarchy_rules(request):
    """Role hierarchy and assignment rules (SuperAdmin / Project Lead)."""
    err = check_hierarchy_access(request.current_user)
    if err:
        return err

    actor = request.current_user
    if is_super_admin(actor):
        assignable = list(SUPERADMIN_ASSIGNABLE_ROLES)
    else:
        assignable = list(PROJECT_LEAD_ASSIGNABLE_ROLES)

    return json_success(
        {
            "roles": [
                {"value": UserRole.SUPERADMIN, "label": "Super Admin", "rank": 4},
                {"value": UserRole.PROJECT_LEAD, "label": "Project Lead", "rank": 3},
                {"value": UserRole.DEVELOPER, "label": "Developer", "rank": 2},
                {"value": UserRole.CLIENT, "label": "Client", "rank": 1},
            ],
            "assignableRoles": assignable,
            "protectedRoles": [UserRole.SUPERADMIN],
            "actorRole": actor.role,
        }
    )


@api_view(["POST"])
@require_auth
@require_roles(UserRole.SUPERADMIN, UserRole.PROJECT_LEAD)
def assign_role(request, user_id):
    """Change a user's role with hierarchy validation."""
    pk = parse_int(user_id)
    if pk is None:
        return json_error("Invalid user id")

    target = get_object_or_404(User, pk=pk)
    actor = request.current_user
    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    new_role = data.get("role")
    if new_role not in UserRole.values:
        return json_error(f"role must be one of: {', '.join(UserRole.values)}")

    err = check_can_manage_user(actor, target)
    if err:
        return err
    err = check_can_assign_role(actor, target, new_role)
    if err:
        return err

    old_role = target.role
    target.role = new_role
    target.save(update_fields=["role", "updated_at"])

    log_activity(
        actor,
        "ROLE_CHANGED",
        f"Changed {target.email} role from {old_role} to {new_role}",
        entity_type="user",
        entity_id=target.id,
        metadata={"old_role": old_role, "new_role": new_role},
    )

    return json_success(user_to_dict(target), message="Role updated")


@api_view(["GET"])
@require_auth
def activity_list(request):
    err = check_activity_access(request.current_user)
    if err:
        return err

    limit = min(parse_int(request.GET.get("limit")) or 50, 200)
    logs = ActivityLog.objects.select_related("user").all()[:limit]
    return json_success([activity_to_dict(e) for e in logs])
