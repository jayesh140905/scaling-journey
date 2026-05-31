from datetime import datetime

from django.db.models import Q
from django.shortcuts import get_object_or_404

from audit.services import log_activity
from core.permissions import (
    assignable_users_for_project,
    can_access_project,
    filter_projects_for_user,
    is_super_admin,
)
from core.rbac import (
    check_can_create_project,
    check_can_delete_project,
    check_can_edit_project,
    require_auth,
    require_not_client,
)
from core.utils import api_view, json_error, json_success, parse_int, parse_json_body
from projects.models import Project, ProjectMember, ProjectPriority, ProjectStatus
from projects.serializers import project_to_dict
from users.models import User
from users.serializers import user_to_dict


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


def _get_project_queryset(request):
    qs = Project.objects.prefetch_related(
        "members__user",
        "tasks__assignees",
    ).select_related("team_lead")

    search = request.GET.get("search") or request.GET.get("q")
    if search:
        qs = qs.filter(title__icontains=search.strip())

    status = request.GET.get("status")
    if status:
        qs = qs.filter(status=status.upper())

    priority = request.GET.get("priority")
    if priority:
        qs = qs.filter(priority=priority.upper())

    user = getattr(request, "current_user", None)
    if user:
        qs = filter_projects_for_user(qs, user)
    return qs


def _sync_team_members(project, data):
    member_ids = data.get("team_member_ids") or data.get("member_ids")
    member_emails = data.get("team_members") or data.get("member_emails")

    users = []
    if member_ids:
        users = list(User.objects.filter(id__in=member_ids))
    elif member_emails:
        users = list(User.objects.filter(email__in=member_emails))

    team_lead_id = data.get("team_lead") or data.get("team_lead_id")
    if team_lead_id:
        lead_pk = parse_int(team_lead_id)
        lead = User.objects.filter(pk=lead_pk).first() if lead_pk else User.objects.filter(email=team_lead_id).first()
        if lead and lead not in users:
            users.append(lead)
        if lead:
            project.team_lead = lead

    for user in users:
        ProjectMember.objects.get_or_create(user=user, project=project)


@api_view(["GET"])
@require_auth
def project_list(request):
    projects = _get_project_queryset(request)
    return json_success([project_to_dict(p) for p in projects])


@api_view(["GET"])
@require_auth
def project_detail(request, project_id):
    pk = parse_int(project_id)
    if pk is None:
        return json_error("Invalid project id")
    project = get_object_or_404(_get_project_queryset(request), pk=pk)
    if not can_access_project(request.current_user, project):
        return json_error("You do not have access to this project", status=403)
    return json_success(project_to_dict(project))


@api_view(["GET"])
@require_auth
def project_assignees(request, project_id):
    """Users who can be assigned to tasks in this project (role-filtered)."""
    pk = parse_int(project_id)
    if pk is None:
        return json_error("Invalid project id")
    project = get_object_or_404(_get_project_queryset(request), pk=pk)
    if not can_access_project(request.current_user, project):
        return json_error("You do not have access to this project", status=403)
    users = assignable_users_for_project(project, request.current_user)
    return json_success([user_to_dict(u, include_permissions=False) for u in users])


@api_view(["POST"])
@require_auth
@require_not_client
def project_create(request):
    err = check_can_create_project(request.current_user)
    if err:
        return err

    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    title = (data.get("title") or data.get("name") or "").strip()
    if not title:
        return json_error("title is required")

    status = data.get("status", ProjectStatus.ACTIVE)
    priority = data.get("priority", ProjectPriority.MEDIUM)
    if status not in ProjectStatus.values:
        return json_error(f"status must be one of: {', '.join(ProjectStatus.values)}")
    if priority not in ProjectPriority.values:
        return json_error(f"priority must be one of: {', '.join(ProjectPriority.values)}")

    progress = data.get("progress", 0)
    try:
        progress = max(0, min(100, int(progress)))
    except (TypeError, ValueError):
        progress = 0

    project = Project.objects.create(
        title=title,
        description=data.get("description", ""),
        status=status,
        priority=priority,
        progress=progress,
        start_date=_parse_date(data.get("start_date")),
        end_date=_parse_date(data.get("end_date")),
    )

    creator = request.current_user
    if creator and not is_super_admin(creator):
        if not (data.get("team_lead") or data.get("team_lead_id")):
            data["team_lead"] = creator.id
        emails = list(data.get("team_members") or data.get("member_emails") or [])
        if creator.email not in emails:
            emails.append(creator.email)
        data["team_members"] = emails
        data["member_emails"] = emails

    _sync_team_members(project, data)
    project.save()
    log_activity(
        request.current_user,
        "PROJECT_CREATED",
        f"Created project: {project.title}",
        entity_type="project",
        entity_id=project.id,
    )
    return json_success(project_to_dict(project), message="Project created", status=201)


@api_view(["POST"])
@require_auth
@require_not_client
def project_update(request, project_id):
    pk = parse_int(project_id)
    if pk is None:
        return json_error("Invalid project id")
    project = get_object_or_404(Project, pk=pk)
    err = check_can_edit_project(request.current_user, project)
    if err:
        return err

    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    if "title" in data or "name" in data:
        project.title = (data.get("title") or data.get("name") or project.title).strip()
    if "description" in data:
        project.description = data["description"]
    if "status" in data and data["status"] in ProjectStatus.values:
        project.status = data["status"]
    if "priority" in data and data["priority"] in ProjectPriority.values:
        project.priority = data["priority"]
    if "progress" in data:
        try:
            project.progress = max(0, min(100, int(data["progress"])))
        except (TypeError, ValueError):
            pass
    if "start_date" in data:
        project.start_date = _parse_date(data["start_date"])
    if "end_date" in data:
        project.end_date = _parse_date(data["end_date"])
    if "team_lead" in data or "team_lead_id" in data:
        raw_lead = data.get("team_lead") or data.get("team_lead_id")
        lead_pk = parse_int(raw_lead)
        if lead_pk:
            project.team_lead = User.objects.filter(pk=lead_pk).first()
        elif raw_lead:
            project.team_lead = User.objects.filter(email=raw_lead).first()
        else:
            project.team_lead = None

    project.save()
    _sync_team_members(project, data)
    log_activity(
        request.current_user,
        "PROJECT_UPDATED",
        f"Updated project: {project.title}",
        entity_type="project",
        entity_id=project.id,
    )
    return json_success(project_to_dict(project), message="Project updated")


@api_view(["POST", "DELETE"])
@require_auth
@require_not_client
def project_delete(request, project_id):
    pk = parse_int(project_id)
    if pk is None:
        return json_error("Invalid project id")
    project = get_object_or_404(Project, pk=pk)
    err = check_can_delete_project(request.current_user, project)
    if err:
        return err
    title = project.title
    project.delete()
    log_activity(
        request.current_user,
        "PROJECT_DELETED",
        f"Deleted project: {title}",
        entity_type="project",
        entity_id=pk,
    )
    return json_success(message="Project deleted")


@api_view(["GET"])
@require_auth
def project_search(request):
    q = (request.GET.get("q") or request.GET.get("search") or "").strip()
    if not q:
        return json_error("Query parameter 'q' or 'search' is required")
    projects = filter_projects_for_user(
        Project.objects.filter(
            Q(title__icontains=q) | Q(description__icontains=q)
        ).prefetch_related("members__user", "tasks__assignees"),
        request.current_user,
    )
    return json_success([project_to_dict(p) for p in projects])
