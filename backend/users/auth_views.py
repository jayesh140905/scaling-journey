from audit.services import log_activity
from core.auth import get_current_user, login_user, logout_user
from core.permissions import permissions_payload
from core.utils import api_view, json_error, json_success, parse_json_body
from users.models import AVATAR_COLORS, User, UserRole
from users.serializers import user_to_dict


@api_view(["POST"])
def register(request):
    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not name or not email or not password:
        return json_error("name, email, and password are required")

    if len(password) < 6:
        return json_error("Password must be at least 6 characters")

    if User.objects.filter(email=email).exists():
        return json_error("An account with this email already exists", status=409)

    # Public registration is always Client (prevent privilege escalation)
    user = User(
        name=name,
        email=email,
        role=UserRole.CLIENT,
        avatar_color=data.get("avatar_color") or AVATAR_COLORS[0],
        image=data.get("image", ""),
    )
    user.set_password(password)
    user.save()

    login_user(request, user)
    log_activity(user, "REGISTER", f"New account registered: {email}", entity_type="user", entity_id=user.id)
    return json_success(user_to_dict(user), message="Account created", status=201)


@api_view(["POST"])
def login(request):
    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return json_error("email and password are required")

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return json_error("Invalid email or password", status=401)

    if not user.check_password(password):
        return json_error("Invalid email or password", status=401)

    login_user(request, user)
    log_activity(user, "LOGIN", f"User logged in: {email}", entity_type="user", entity_id=user.id)
    return json_success(user_to_dict(user), message="Logged in successfully")


@api_view(["POST"])
def logout(request):
    logout_user(request)
    return json_success(message="Logged out successfully")


@api_view(["GET"])
def me(request):
    user = get_current_user(request)
    if not user:
        return json_error("Not authenticated", status=401)
    data = user_to_dict(user)
    data["permissions"] = permissions_payload(user)
    return json_success(data)
