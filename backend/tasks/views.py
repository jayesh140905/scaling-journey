from datetime import datetime

from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone

from audit.services import log_activity
from core.permissions import (
    accessible_project_ids,
    can_access_project,
    can_assign_tasks,
)
from core.rbac import (
    check_can_create_task,
    check_can_edit_task,
    require_auth,
    require_not_client,
)
from core.utils import api_view, json_error, json_success, parse_int, parse_json_body
from projects.models import Project
from tasks.assignee_utils import (
    assignee_ids_requested,
    parse_assignee_ids_from_body,
    resolve_assignee_users,
    set_task_assignees,
)
from tasks.models import Task, TaskPriority, TaskStatus, TaskType
from tasks.serializers import task_to_dict
from users.models import User, UserRole


def _task_queryset_base():
    return Task.objects.select_related("project").prefetch_related("assignees")


def _parse_date(value):
    if not value:
        return None
    if isinstance(value, str):
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00")).date()
        except ValueError:
            try:
                return datetime.strptime(value[:10], "%Y-%m-%d").date()
            except ValueError:
                return None
    return value


def _get_task_queryset(request):
    qs = _task_queryset_base()

    search = request.GET.get("search") or request.GET.get("q")
    if search:
        qs = qs.filter(
            Q(title__icontains=search.strip())
            | Q(description__icontains=search.strip())
        )

    status = request.GET.get("status")
    if status:
        qs = qs.filter(status=status.upper())

    priority = request.GET.get("priority")
    if priority:
        qs = qs.filter(priority=priority.upper())

    assignee = request.GET.get("assignee") or request.GET.get("assignee_id")
    if assignee:
        pk = parse_int(assignee)
        if pk:
            qs = qs.filter(assignees__id=pk).distinct()

    project_id = request.GET.get("project") or request.GET.get("project_id")
    if project_id:
        pk = parse_int(project_id)
        if pk:
            qs = qs.filter(project_id=pk)

    user = getattr(request, "current_user", None)
    if user:
        ids = accessible_project_ids(user)
        if ids is not None:
            qs = qs.filter(project_id__in=ids)

    return qs


@api_view(["GET"])
@require_auth
def task_list(request):
    tasks = _get_task_queryset(request)
    return json_success([task_to_dict(t, include_comments=False) for t in tasks])


@api_view(["GET"])
@require_auth
def task_detail(request, task_id):
    pk = parse_int(task_id)
    if pk is None:
        return json_error("Invalid task id")
    task = get_object_or_404(_task_queryset_base(), pk=pk)
    if not can_access_project(request.current_user, task.project):
        return json_error("You do not have access to this task", status=403)
    return json_success(task_to_dict(task))


@api_view(["GET"])
@require_auth
def tasks_by_project(request, project_id):
    pk = parse_int(project_id)
    if pk is None:
        return json_error("Invalid project id")
    project = get_object_or_404(Project, pk=pk)
    if not can_access_project(request.current_user, project):
        return json_error("You do not have access to this project", status=403)
    tasks = _get_task_queryset(request).filter(project_id=pk)
    return json_success([task_to_dict(t, include_comments=False) for t in tasks])


@api_view(["GET"])
@require_auth
def my_tasks(request):
    user = request.current_user
    tasks = _task_queryset_base().filter(assignees=user).distinct()
    ids = accessible_project_ids(user)
    if ids is not None:
        tasks = tasks.filter(project_id__in=ids)
    return json_success([task_to_dict(t, include_comments=False) for t in tasks])


@api_view(["POST"])
@require_auth
@require_not_client
def task_create(request):
    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    title = (data.get("title") or "").strip()
    project_id = parse_int(data.get("project") or data.get("projectId") or data.get("project_id"))
    if not title:
        return json_error("title is required")
    if not project_id:
        return json_error("project id is required")

    project = get_object_or_404(Project, pk=project_id)
    actor = request.current_user
    err = check_can_create_task(actor, project)
    if err:
        return err

    status = data.get("status", TaskStatus.TODO)
    priority = data.get("priority", TaskPriority.MEDIUM)
    task_type = data.get("type", TaskType.TASK)
    if status not in TaskStatus.values:
        return json_error(f"status must be one of: {', '.join(TaskStatus.values)}")
    if priority not in TaskPriority.values:
        return json_error(f"priority must be one of: {', '.join(TaskPriority.values)}")
    if task_type not in TaskType.values:
        return json_error(f"type must be one of: {', '.join(TaskType.values)}")

    assignee_ids = parse_assignee_ids_from_body(data)
    if assignee_ids is None:
        return json_error("assigneeIds must be a list of user ids")
    if assignee_ids and not can_assign_tasks(actor):
        assignee_ids = [actor.id]
    if actor.role == UserRole.DEVELOPER and not assignee_ids:
        assignee_ids = [actor.id]

    users, assignee_err = resolve_assignee_users(project, actor, assignee_ids)
    if assignee_err:
        return json_error(assignee_err, status=400)

    task = Task.objects.create(
        title=title,
        description=data.get("description", ""),
        type=task_type,
        priority=priority,
        status=status,
        due_date=_parse_date(data.get("due_date")),
        project=project,
    )
    set_task_assignees(task, users)

    task = _task_queryset_base().get(pk=task.pk)
    log_activity(
        actor,
        "TASK_CREATED",
        f"Created task '{task.title}' in {project.title}",
        entity_type="task",
        entity_id=task.id,
    )
    return json_success(task_to_dict(task), message="Task created", status=201)


@api_view(["POST"])
@require_auth
@require_not_client
def task_update(request, task_id):
    pk = parse_int(task_id)
    if pk is None:
        return json_error("Invalid task id")
    task = get_object_or_404(Task, pk=pk)
    actor = request.current_user
    err = check_can_edit_task(actor, task)
    if err:
        return err

    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    if assignee_ids_requested(data) and not can_assign_tasks(actor):
        return json_error("Only Project Lead and SuperAdmin can reassign tasks", status=403)

    if "title" in data:
        task.title = (data["title"] or task.title).strip()
    if "description" in data:
        task.description = data["description"]
    if "type" in data and data["type"] in TaskType.values:
        task.type = data["type"]
    if "priority" in data and data["priority"] in TaskPriority.values:
        task.priority = data["priority"]
    if "status" in data and data["status"] in TaskStatus.values:
        task.status = data["status"]
    if "due_date" in data:
        task.due_date = _parse_date(data["due_date"])
    if assignee_ids_requested(data):
        assignee_ids = parse_assignee_ids_from_body(data)
        if assignee_ids is None:
            return json_error("assigneeIds must be a list of user ids")
        users, assignee_err = resolve_assignee_users(task.project, actor, assignee_ids)
        if assignee_err:
            return json_error(assignee_err, status=400)
        set_task_assignees(task, users)
    if "project" in data or "projectId" in data:
        pid = parse_int(data.get("project") or data.get("projectId"))
        if pid:
            task.project = get_object_or_404(Project, pk=pid)

    task.save()
    task = _task_queryset_base().get(pk=task.pk)
    log_activity(actor, "TASK_UPDATED", f"Updated task '{task.title}'", entity_type="task", entity_id=task.id)
    return json_success(task_to_dict(task), message="Task updated")


@api_view(["POST"])
@require_auth
@require_not_client
def task_status_update(request, task_id):
    pk = parse_int(task_id)
    if pk is None:
        return json_error("Invalid task id")
    task = get_object_or_404(Task, pk=pk)
    err = check_can_edit_task(request.current_user, task)
    if err:
        return err

    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    status = data.get("status")
    if status not in TaskStatus.values:
        return json_error(f"status must be one of: {', '.join(TaskStatus.values)}")

    task.status = status
    task.save(update_fields=["status", "updated_at"])
    task = _task_queryset_base().get(pk=task.pk)
    log_activity(
        request.current_user,
        "TASK_STATUS_CHANGED",
        f"Task '{task.title}' → {status}",
        entity_type="task",
        entity_id=task.id,
    )
    return json_success(task_to_dict(task), message="Task status updated")


@api_view(["POST", "DELETE"])
@require_auth
@require_not_client
def task_delete(request, task_id):
    pk = parse_int(task_id)
    if pk is None:
        return json_error("Invalid task id")
    task = get_object_or_404(Task, pk=pk)
    err = check_can_edit_task(request.current_user, task)
    if err:
        return err
    title = task.title
    task.delete()
    log_activity(
        request.current_user,
        "TASK_DELETED",
        f"Deleted task '{title}'",
        entity_type="task",
        entity_id=pk,
    )
    return json_success(message="Task deleted")


@api_view(["GET"])
@require_auth
def task_search(request):
    q = (request.GET.get("q") or request.GET.get("search") or "").strip()
    if not q:
        return json_error("Query parameter 'q' or 'search' is required")
    tasks = _get_task_queryset(request).filter(
        Q(title__icontains=q) | Q(description__icontains=q)
    )
    return json_success([task_to_dict(t, include_comments=False) for t in tasks])


@api_view(["GET"])
@require_auth
def overdue_tasks(request):
    today = timezone.localdate()
    tasks = _get_task_queryset(request).filter(
        due_date__lt=today,
        status__in=[TaskStatus.TODO, TaskStatus.IN_PROGRESS],
    )
    return json_success([task_to_dict(t, include_comments=False) for t in tasks])
