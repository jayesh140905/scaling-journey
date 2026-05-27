from django.shortcuts import get_object_or_404

from audit.services import log_activity
from core.permissions import can_view_users, is_protected_super_admin, is_super_admin
from core.rbac import (
    check_can_assign_role,
    check_can_create_users,
    check_can_manage_user,
    require_auth,
    require_roles,
)
from core.utils import api_view, json_error, json_success, parse_int, parse_json_body
from users.models import AVATAR_COLORS, User, UserRole
from users.serializers import user_to_dict


def _visible_users_queryset(actor):
    qs = User.objects.all()
    if is_super_admin(actor):
        return qs
    if actor.role == UserRole.PROJECT_LEAD:
        return qs.exclude(role=UserRole.SUPERADMIN)
    return qs.none()


@api_view(["GET"])
@require_auth
def user_list(request):
    if not can_view_users(request.current_user):
        return json_error("You cannot view the user list", status=403)
    users = _visible_users_queryset(request.current_user)
    return json_success([user_to_dict(u, include_permissions=False) for u in users])


@api_view(["GET"])
@require_auth
def user_detail(request, user_id):
    pk = parse_int(user_id)
    if pk is None:
        return json_error("Invalid user id", status=400)
    target = get_object_or_404(User, pk=pk)
    actor = request.current_user
    if not can_view_users(actor) and actor.id != pk:
        return json_error("Forbidden", status=403)
    if actor.role == UserRole.PROJECT_LEAD and is_protected_super_admin(target):
        return json_error("Forbidden", status=403)
    return json_success(user_to_dict(target, include_projects=True))


@api_view(["POST"])
@require_auth
@require_roles(UserRole.SUPERADMIN, UserRole.PROJECT_LEAD)
def user_create(request):
    actor = request.current_user
    err = check_can_create_users(actor)
    if err:
        return err

    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    if not name or not email:
        return json_error("name and email are required")

    if User.objects.filter(email=email).exists():
        return json_error("A user with this email already exists", status=409)

    role = data.get("role", UserRole.DEVELOPER)
    if role not in UserRole.values:
        return json_error(f"role must be one of: {', '.join(UserRole.values)}")

    err = check_can_assign_role(actor, User(name=name, email=email, role=role), role)
    if err:
        return err

    user = User(
        name=name,
        email=email,
        role=role,
        avatar_initials=data.get("avatar_initials", ""),
        avatar_color=data.get("avatar_color") or AVATAR_COLORS[0],
        image=data.get("image", ""),
    )
    raw_password = data.get("password")
    if raw_password:
        if len(raw_password) < 6:
            return json_error("Password must be at least 6 characters")
        user.set_password(raw_password)
    user.save()

    log_activity(
        actor,
        "USER_CREATED",
        f"Created user {email} as {role}",
        entity_type="user",
        entity_id=user.id,
    )
    return json_success(user_to_dict(user), message="User created", status=201)


@api_view(["POST"])
@require_auth
def user_update(request, user_id):
    pk = parse_int(user_id)
    if pk is None:
        return json_error("Invalid user id")
    target = get_object_or_404(User, pk=pk)
    actor = request.current_user

    err = check_can_manage_user(actor, target)
    if err:
        return err

    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    if "role" in data:
        new_role = data["role"]
        err = check_can_assign_role(actor, target, new_role)
        if err:
            return err
        target.role = new_role

    if "name" in data:
        target.name = data["name"].strip() or target.name
    if "email" in data:
        email = data["email"].strip().lower()
        if User.objects.exclude(pk=pk).filter(email=email).exists():
            return json_error("Email already in use", status=409)
        target.email = email
    if "avatar_initials" in data:
        target.avatar_initials = data["avatar_initials"]
    if "avatar_color" in data:
        target.avatar_color = data["avatar_color"]
    if "image" in data:
        target.image = data["image"]
    if "password" in data and data["password"]:
        if len(data["password"]) < 6:
            return json_error("Password must be at least 6 characters")
        target.set_password(data["password"])

    target.save()
    log_activity(
        actor,
        "USER_UPDATED",
        f"Updated user {target.email}",
        entity_type="user",
        entity_id=target.id,
    )
    return json_success(user_to_dict(target), message="User updated")


@api_view(["POST", "DELETE"])
@require_auth
def user_delete(request, user_id):
    pk = parse_int(user_id)
    if pk is None:
        return json_error("Invalid user id")
    target = get_object_or_404(User, pk=pk)
    actor = request.current_user

    if is_protected_super_admin(target):
        return json_error("SuperAdmin accounts cannot be deleted", status=403)

    err = check_can_manage_user(actor, target)
    if err:
        return err

    if actor.id == target.id:
        return json_error("You cannot delete your own account via API", status=403)

    email = target.email
    target.delete()
    log_activity(
        actor,
        "USER_DELETED",
        f"Deleted user {email}",
        entity_type="user",
        entity_id=pk,
    )
    return json_success(message="User deleted")
