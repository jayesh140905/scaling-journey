from functools import wraps

from users.models import User


def get_current_user(request):
    user_id = request.session.get("user_id")
    if not user_id:
        return None
    try:
        return User.objects.get(pk=user_id)
    except User.DoesNotExist:
        return None


def login_user(request, user):
    request.session["user_id"] = user.id
    request.session.save()


def logout_user(request):
    request.session.flush()


def login_required_view(view_func):
    """View-level guard (middleware already enforces API auth)."""

    @wraps(view_func)
    def wrapped(request, *args, **kwargs):
        user = get_current_user(request)
        if not user:
            from core.utils import json_error

            return json_error("Authentication required", status=401)
        request.current_user = user
        return view_func(request, *args, **kwargs)

    return wrapped
