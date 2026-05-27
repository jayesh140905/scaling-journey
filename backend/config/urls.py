from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def api_root(request):
    return JsonResponse(
        {
            "success": True,
            "message": "Project Management API",
            "endpoints": {
                "users": "/api/users/",
                "projects": "/api/projects/",
                "tasks": "/api/tasks/",
                "comments": "/api/comments/",
                "dashboard": "/api/dashboard/stats/",
                "chatbot": "/api/chatbot/project/<id>/",
                "raci": "/api/raci/project/<id>/",
                "auth": "/api/auth/login/",
            },
        }
    )


urlpatterns = [
    path("", api_root, name="root"),
    path("admin/", admin.site.urls),
    path("api/", api_root, name="api-root"),
    path("api/auth/", include("users.auth_urls")),
    path("api/users/", include("users.urls")),
    path("api/projects/", include("projects.urls")),
    path("api/tasks/", include("tasks.urls")),
    path("api/comments/", include("comments.urls")),
    path("api/dashboard/", include("dashboard.urls")),
    path("api/chatbot/", include("chatbot.urls")),
    path("api/raci/", include("raci.urls")),
]
