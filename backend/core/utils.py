import json
from functools import wraps

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods


def json_success(data=None, message="Success", status=200):
    payload = {"success": True, "message": message}
    if data is not None:
        payload["data"] = data
    return JsonResponse(payload, status=status)


def json_error(message="Error", status=400, errors=None):
    payload = {"success": False, "message": message}
    if errors is not None:
        payload["errors"] = errors
    return JsonResponse(payload, status=status)


def parse_json_body(request):
    if not request.body:
        return {}
    try:
        return json.loads(request.body.decode("utf-8"))
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None


def api_view(methods=None):
    """Decorator: csrf_exempt + restrict HTTP methods."""

    def decorator(view_func):
        allowed = methods or ["GET"]

        @csrf_exempt
        @require_http_methods(allowed)
        @wraps(view_func)
        def wrapped(request, *args, **kwargs):
            return view_func(request, *args, **kwargs)

        return wrapped

    return decorator


def parse_int(value, field_name="id"):
    try:
        return int(value)
    except (TypeError, ValueError):
        return None
