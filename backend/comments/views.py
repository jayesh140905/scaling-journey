from django.shortcuts import get_object_or_404

from audit.services import log_activity
from comments.models import Comment
from comments.serializers import comment_to_dict
from core.permissions import can_access_project, can_edit_task
from core.rbac import require_auth, require_not_client
from core.utils import api_view, json_error, json_success, parse_int, parse_json_body
from tasks.models import Task


@api_view(["GET"])
@require_auth
def comments_by_task(request, task_id):
    pk = parse_int(task_id)
    if pk is None:
        return json_error("Invalid task id")
    task = get_object_or_404(Task, pk=pk)
    if not can_access_project(request.current_user, task.project):
        return json_error("Forbidden", status=403)
    comments = Comment.objects.filter(task_id=pk).select_related("user")
    return json_success([comment_to_dict(c) for c in comments])


@api_view(["POST"])
@require_auth
@require_not_client
def comment_create(request):
    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    message = (data.get("message") or data.get("content") or "").strip()
    task_id = parse_int(data.get("task") or data.get("taskId") or data.get("task_id"))

    if not message:
        return json_error("message is required")
    if not task_id:
        return json_error("task id is required")

    task = get_object_or_404(Task, pk=task_id)
    actor = request.current_user
    if not can_edit_task(actor, task) and not can_access_project(actor, task.project):
        return json_error("Forbidden", status=403)

    comment = Comment.objects.create(user=actor, task=task, message=message)
    log_activity(actor, "COMMENT_ADDED", f"Comment on task '{task.title}'", entity_type="task", entity_id=task.id)
    return json_success(comment_to_dict(comment), message="Comment created", status=201)


@api_view(["POST", "DELETE"])
@require_auth
@require_not_client
def comment_delete(request, comment_id):
    pk = parse_int(comment_id)
    if pk is None:
        return json_error("Invalid comment id")
    comment = get_object_or_404(Comment.objects.select_related("task__project"), pk=pk)
    if comment.user_id != request.current_user.id and not can_edit_task(
        request.current_user, comment.task
    ):
        return json_error("Forbidden", status=403)
    comment.delete()
    return json_success(message="Comment deleted")
