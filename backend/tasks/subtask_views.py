from django.shortcuts import get_object_or_404

from audit.services import log_activity
from core.permissions import can_access_project, can_edit_task
from core.rbac import require_auth, require_not_client
from core.utils import api_view, json_error, json_success, parse_int, parse_json_body
from tasks.models import Subtask, Task, TaskStatus
from tasks.serializers import subtask_to_dict
from users.models import User


@api_view(["GET"])
@require_auth
def subtasks_by_task(request, task_id):
    pk = parse_int(task_id)
    if pk is None:
        return json_error("Invalid task id")
    task = get_object_or_404(Task, pk=pk)
    if not can_access_project(request.current_user, task.project):
        return json_error("Forbidden", status=403)
    subtasks = Subtask.objects.filter(task=task).select_related("assignee")
    return json_success([subtask_to_dict(s) for s in subtasks])


@api_view(["POST"])
@require_auth
@require_not_client
def subtask_create(request, task_id):
    pk = parse_int(task_id)
    if pk is None:
        return json_error("Invalid task id")
    task = get_object_or_404(Task, pk=pk)
    actor = request.current_user
    if not can_edit_task(actor, task):
        return json_error("You cannot add subtasks to this task", status=403)

    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    title = (data.get("title") or "").strip()
    if not title:
        return json_error("title is required")

    status = data.get("status", TaskStatus.TODO)
    if status not in TaskStatus.values:
        return json_error("Invalid status")

    assignee_id = parse_int(data.get("assigneeId") or data.get("assignee_id"))
    assignee = User.objects.filter(pk=assignee_id).first() if assignee_id else actor

    subtask = Subtask.objects.create(
        task=task,
        title=title,
        description=data.get("description", ""),
        status=status,
        assignee=assignee,
    )
    log_activity(
        actor,
        "SUBTASK_CREATED",
        f"Subtask '{title}' on task '{task.title}'",
        entity_type="subtask",
        entity_id=subtask.id,
    )
    return json_success(subtask_to_dict(subtask), message="Subtask created", status=201)


@api_view(["POST"])
@require_auth
@require_not_client
def subtask_update(request, subtask_id):
    pk = parse_int(subtask_id)
    if pk is None:
        return json_error("Invalid subtask id")
    subtask = get_object_or_404(Subtask.objects.select_related("task__project"), pk=pk)
    if not can_edit_task(request.current_user, subtask.task):
        return json_error("Forbidden", status=403)

    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    if "title" in data:
        subtask.title = (data["title"] or subtask.title).strip()
    if "description" in data:
        subtask.description = data["description"]
    if "status" in data and data["status"] in TaskStatus.values:
        subtask.status = data["status"]

    subtask.save()
    return json_success(subtask_to_dict(subtask), message="Subtask updated")


@api_view(["POST", "DELETE"])
@require_auth
@require_not_client
def subtask_delete(request, subtask_id):
    pk = parse_int(subtask_id)
    if pk is None:
        return json_error("Invalid subtask id")
    subtask = get_object_or_404(Subtask.objects.select_related("task"), pk=pk)
    if not can_edit_task(request.current_user, subtask.task):
        return json_error("Forbidden", status=403)
    subtask.delete()
    return json_success(message="Subtask deleted")
