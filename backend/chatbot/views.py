from django.shortcuts import get_object_or_404

from chatbot.assistant import generate_project_reply
from chatbot.models import ChatRole, ProjectChatMessage
from chatbot.serializers import message_to_dict
from core.permissions import can_access_project
from core.rbac import require_auth, require_not_client, require_roles
from core.utils import api_view, json_error, json_success, parse_int, parse_json_body
from projects.models import Project
from tasks.models import Task
from users.models import UserRole


def _project_or_404(project_id):
    pk = parse_int(project_id)
    if pk is None:
        return None, json_error("Invalid project id", status=400)
    project = get_object_or_404(Project, pk=pk)
    return project, None


@api_view(["GET"])
@require_auth
def chat_history(request, project_id):
    project, err = _project_or_404(project_id)
    if err:
        return err
    if not can_access_project(request.current_user, project):
        return json_error("Forbidden", status=403)

    messages = ProjectChatMessage.objects.filter(project=project)
    return json_success([message_to_dict(m) for m in messages])


@api_view(["POST"])
@require_auth
@require_not_client
def chat_send(request, project_id):
    project, err = _project_or_404(project_id)
    if err:
        return err
    if not can_access_project(request.current_user, project):
        return json_error("Forbidden", status=403)

    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    content = (data.get("message") or data.get("content") or "").strip()
    if not content:
        return json_error("message is required")

    tasks = list(
        Task.objects.filter(project=project).prefetch_related("assignees").order_by("-created_at")
    )

    user_message = ProjectChatMessage.objects.create(
        project=project,
        role=ChatRole.USER,
        content=content,
    )

    reply_text = generate_project_reply(project, tasks, content)
    assistant_message = ProjectChatMessage.objects.create(
        project=project,
        role=ChatRole.ASSISTANT,
        content=reply_text,
    )

    return json_success(
        {
            "userMessage": message_to_dict(user_message),
            "assistantMessage": message_to_dict(assistant_message),
        },
        message="Message sent",
        status=201,
    )


@api_view(["POST", "DELETE"])
@require_auth
@require_roles(UserRole.SUPERADMIN, UserRole.PROJECT_LEAD)
def chat_clear(request, project_id):
    project, err = _project_or_404(project_id)
    if err:
        return err

    ProjectChatMessage.objects.filter(project=project).delete()
    return json_success(message="Chat history cleared")
