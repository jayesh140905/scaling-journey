"""
RACI matrix API — per-project rows with R/A/C/I columns (multi-member per role).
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
from raci.models import RACIAssignment, RACIRow
from raci.serializers import (
    FIELD_TO_ROLE,
    ROLE_FIELDS,
    matrix_payload,
    raci_row_to_dict,
)


def _get_project(actor, project_id):
    project = get_object_or_404(Project, pk=project_id)
    if not can_access_project(actor, project):
        return None, json_error("You do not have access to this project", status=403)
    return project, None


def _matrix_members(project, actor):
    """Valid assignable users for RACI multi-selects."""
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


def _parse_user_id_list(data, field):
    """Accept camelCase lists of user ids for a RACI column."""
    camel = f"{field}UserIds"
    raw = data.get(field) if field in data else data.get(camel)
    if raw is None:
        return []
    if not isinstance(raw, list):
        return None
    ids = []
    for item in raw:
        uid = parse_int(item)
        if uid is None:
            return None
        ids.append(uid)
    return list(dict.fromkeys(ids))


@api_view(["POST"])
@require_auth
def raci_row_assignments_set(request, project_id, row_id):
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

    data = parse_json_body(request)
    if data is None:
        return json_error("Invalid JSON body")

    row = get_object_or_404(RACIRow, pk=rid, project=project)
    valid_ids = _valid_member_ids(project, actor)

    role_user_ids = {}
    for field in ROLE_FIELDS:
        ids = _parse_user_id_list(data, field)
        if ids is None:
            return json_error(f"{field} must be a list of user ids")
        for uid in ids:
            if uid not in valid_ids:
                return json_error("User is not a valid project member for RACI", status=400)
        role_user_ids[field] = ids

    responsible = role_user_ids["responsible"]
    accountable = role_user_ids["accountable"]
    if not responsible:
        return json_error("At least one Responsible user is required", status=400)
    if not accountable:
        return json_error("At least one Accountable user is required", status=400)

    RACIAssignment.objects.filter(row=row).delete()
    to_create = []
    for field, ids in role_user_ids.items():
        role = FIELD_TO_ROLE[field]
        for uid in ids:
            to_create.append(RACIAssignment(row=row, user_id=uid, role=role))
    if to_create:
        RACIAssignment.objects.bulk_create(to_create)

    log_activity(
        actor,
        "RACI_ROW_ASSIGNMENTS_UPDATED",
        f"Updated RACI assignments on '{row.title}'",
        entity_type="project",
        entity_id=project.id,
        metadata={"rowId": rid, **role_user_ids},
    )
    return json_success(message="Assignments saved")
