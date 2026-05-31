from django.utils import timezone

from core.permissions import accessible_project_ids, filter_projects_for_user
from core.rbac import require_auth
from core.utils import api_view, json_success
from projects.models import Project, ProjectStatus
from projects.serializers import project_to_dict
from tasks.models import Task, TaskStatus
from tasks.serializers import task_to_dict
from users.models import User


@api_view(["GET"])
@require_auth
def dashboard_stats(request):
    today = timezone.localdate()
    user = request.current_user
    project_qs = filter_projects_for_user(Project.objects.all(), user)
    task_qs = Task.objects.filter(project__in=project_qs)

    total_projects = project_qs.count()
    completed_projects = project_qs.filter(status=ProjectStatus.COMPLETED).count()
    active_projects = project_qs.filter(status=ProjectStatus.ACTIVE).count()
    on_hold_projects = project_qs.filter(status=ProjectStatus.ON_HOLD).count()

    total_tasks = task_qs.count()
    in_progress_tasks = task_qs.filter(status=TaskStatus.IN_PROGRESS).count()
    todo_tasks = task_qs.filter(status=TaskStatus.TODO).count()
    done_tasks = task_qs.filter(status=TaskStatus.DONE).count()
    overdue_tasks = task_qs.filter(
        due_date__lt=today,
        status__in=[TaskStatus.TODO, TaskStatus.IN_PROGRESS],
    ).count()

    team_member_count = User.objects.count()

    recent_tasks = task_qs.prefetch_related("assignees").select_related("project").order_by("-created_at")[:5]
    recent_projects = project_qs.prefetch_related("members__user").order_by("-created_at")[:5]

    my_tasks_count = task_qs.filter(assignees=user).distinct().count()

    return json_success(
        {
            "total_projects": total_projects,
            "completed_projects": completed_projects,
            "active_projects": active_projects,
            "on_hold_projects": on_hold_projects,
            "total_tasks": total_tasks,
            "in_progress_tasks": in_progress_tasks,
            "todo_tasks": todo_tasks,
            "done_tasks": done_tasks,
            "overdue_tasks": overdue_tasks,
            "team_member_count": team_member_count,
            "my_tasks": my_tasks_count,
            "recent_tasks": [
                task_to_dict(t, include_comments=False) for t in recent_tasks
            ],
            "recent_projects": [
                project_to_dict(p, include_tasks=False) for p in recent_projects
            ],
        }
    )


@api_view(["GET"])
@require_auth
def sidebar_data(request):
    """Data for sidebar: project list + optional my tasks for a user."""
    user_id = request.GET.get("user_id")
    projects = Project.objects.order_by("title").values("id", "title", "status")
    payload = {
        "projects": [
            {"id": p["id"], "name": p["title"], "title": p["title"], "status": p["status"]}
            for p in projects
        ],
        "my_tasks": [],
    }
    if user_id:
        try:
            tasks = (
                Task.objects.filter(assignees__id=int(user_id))
                .select_related("project")
                .prefetch_related("assignees")[:20]
            )
            payload["my_tasks"] = [
                {
                    "id": t.id,
                    "title": t.title,
                    "status": t.status,
                    "projectId": t.project_id,
                    "projectName": t.project.title,
                }
                for t in tasks
            ]
        except (TypeError, ValueError):
            pass
    return json_success(payload)
