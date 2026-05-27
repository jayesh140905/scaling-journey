"""
RACI matrix API — per-project rows, members as columns, R/A/C/I assignments.
"""

from django.shortcuts import get_object_or_404

from audit.services import log_activity
from core.permissions import (
    assignable_users_for_project,
    can_access_project,
    can_edit_raci,
    can_view_raci,
)
from core.rbac import require_auth
from core.utils import api_view, json_error, json_success, parse_int, parse_json_body
from projects.models import Project
from raci.models import RACIAssignment, RACIRole, RACIRow
from raci.serializers import matrix_payload, raci_assignment_to_dict, raci_row_to_dict


def _get_project(actor, project_id):
    project = get_object_or_404(Project, pk=project_id)
    if not can_access_project(actor, project):
        return None, json_error("You do not have access to this project", status=403)
    return project, None


def _matrix_members(project, actor):
    """Valid column users: project team with assignable roles (+ lead)."""
    return list(assignable_users_for_project(project, actor))


def _valid_member_ids(project, actor):
    return {u.id for u in _matrix_members(project, actor)}


def _seed_rows_from_tasks(project):
    """Create RACI rows from existing tasks when matrix is empty."""
    if RACIRow.objects.filter(project=project).exists():
        return
    for idx, task in enumerate(project.tasks.order_by("id")):
        RACIRow.objects.create(
            project=project,
            title=task.title,
            task=task,
            sort_order=idx,
        )


@api_view(["GET"])
@require_auth
def raci_matrix(request, project_id):
    pk = parse_int(project_id)
    if pk is None:
        return json_error("Invalid project id")
    actor = request.current_user
    project, err = _get_project(actor, pk)
    if err:
        return err
    if not can_view_raci(actor, project):
        return json_error("You cannot view this RACI matrix", status=403)

    _seed_rows_from_tasks(project)

    rows = list(RACIRow.objects.filter(project=project).select_related("task"))
    members = _matrix_members(project, actor)
    member_ids = {m.id for m in members}
    assignments = list(
        RACIAssignment.objects.filter(row__project=project, user_id__in=member_ids).select_related(
            "row", "user"
        )
    )
    can_edit = can_edit_raci(actor, project)
    return json_success(
        matrix_payload(project, rows, members, assignments, can_edit)
    )


@api_view(["POST"])
@require_auth
def raci_row_create(request, project_id):
    pk = parse_int(project_id)
    if pk is None:
        return json_error("Invalid project id")
    actor = request.current_user
    project, err = _get_project(actor, pk)
    if err:
        return err
    if not can_edit_raci(actor, project):
        return json_error("You cannot edit this RACI matrix", status=403)

    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")
    title = (data.get("title") or "").strip()
    if not title:
        return json_error("title is required")

    task_id = parse_int(data.get("taskId") or data.get("task_id"))
    task = None
    if task_id:
        task = project.tasks.filter(pk=task_id).first()
        if not task:
            return json_error("Task not found in this project", status=400)

    max_order = (
        RACIRow.objects.filter(project=project).order_by("-sort_order").values_list("sort_order", flat=True).first()
    )
    row = RACIRow.objects.create(
        project=project,
        title=title,
        task=task,
        sort_order=(max_order or 0) + 1,
    )
    log_activity(
        actor,
        "RACI_ROW_CREATED",
        f"Added RACI row '{title}' to {project.title}",
        entity_type="project",
        entity_id=project.id,
        metadata={"rowId": row.id},
    )
    return json_success(raci_row_to_dict(row), message="Row created", status=201)


@api_view(["POST", "DELETE"])
@require_auth
def raci_row_delete(request, project_id, row_id):
    pk = parse_int(project_id)
    rid = parse_int(row_id)
    if pk is None or rid is None:
        return json_error("Invalid id")
    actor = request.current_user
    project, err = _get_project(actor, pk)
    if err:
        return err
    if not can_edit_raci(actor, project):
        return json_error("You cannot edit this RACI matrix", status=403)

    row = get_object_or_404(RACIRow, pk=rid, project=project)
    title = row.title
    row.delete()
    log_activity(
        actor,
        "RACI_ROW_DELETED",
        f"Removed RACI row '{title}' from {project.title}",
        entity_type="project",
        entity_id=project.id,
    )
    return json_success(message="Row deleted")


@api_view(["POST"])
@require_auth
def raci_assignment_set(request, project_id):
    pk = parse_int(project_id)
    if pk is None:
        return json_error("Invalid project id")
    actor = request.current_user
    project, err = _get_project(actor, pk)
    if err:
        return err
    if not can_edit_raci(actor, project):
        return json_error("You cannot edit this RACI matrix", status=403)

    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    row_id = parse_int(data.get("rowId") or data.get("row_id"))
    user_id = parse_int(data.get("userId") or data.get("user_id"))
    role = (data.get("role") or "").strip().upper()

    if not row_id or not user_id:
        return json_error("rowId and userId are required")

    row = get_object_or_404(RACIRow, pk=row_id, project=project)
    if user_id not in _valid_member_ids(project, actor):
        return json_error("User is not a valid project member for RACI", status=400)

    if role == "" or role == "NONE":
        RACIAssignment.objects.filter(row=row, user_id=user_id).delete()
        log_activity(
            actor,
            "RACI_ASSIGNMENT_CLEARED",
            f"Cleared RACI for user {user_id} on row '{row.title}'",
            entity_type="project",
            entity_id=project.id,
            metadata={"rowId": row_id, "userId": user_id},
        )
        return json_success(message="Assignment cleared")

    if role not in RACIRole.values:
        return json_error("role must be one of: R, A, C, I")

    assignment, _created = RACIAssignment.objects.update_or_create(
        row=row,
        user_id=user_id,
        defaults={"role": role},
    )
    log_activity(
        actor,
        "RACI_ASSIGNMENT_UPDATED",
        f"Set RACI {role} for user {user_id} on '{row.title}'",
        entity_type="project",
        entity_id=project.id,
        metadata={"rowId": row_id, "userId": user_id, "role": role},
    )
    return json_success(raci_assignment_to_dict(assignment), message="Assignment saved")
