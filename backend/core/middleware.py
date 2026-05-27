from django.http import JsonResponse

from users.models import User

AUTH_EXEMPT_PATHS = {
    "/",
    "/api/",
    "/api/auth/login/",
    "/api/auth/register/",
}


class ApiAuthMiddleware:
    """Require session login for all /api/ routes except auth and API index."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        path = request.path

        if path.startswith("/admin/"):
            return self.get_response(request)

        if path in AUTH_EXEMPT_PATHS or path.rstrip("/") in {p.rstrip("/") for p in AUTH_EXEMPT_PATHS}:
            return self.get_response(request)

        if path.startswith("/api/auth/"):
            return self.get_response(request)

        if path.startswith("/api/"):
            user_id = request.session.get("user_id")
            if not user_id:
                return JsonResponse(
                    {"success": False, "message": "Authentication required. Please log in."},
                    status=401,
                )
            try:
                request.current_user = User.objects.get(pk=user_id)
            except User.DoesNotExist:
                request.session.flush()
                return JsonResponse(
                    {"success": False, "message": "Session invalid. Please log in again."},
                    status=401,
                )

        return self.get_response(request)
