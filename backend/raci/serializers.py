from collections import defaultdict

from raci.models import RACIRole
from users.serializers import user_to_dict

ROLE_TO_FIELD = {
    RACIRole.RESPONSIBLE: "responsible",
    RACIRole.ACCOUNTABLE: "accountable",
    RACIRole.CONSULTED: "consulted",
    RACIRole.INFORMED: "informed",
}

FIELD_TO_ROLE = {v: k for k, v in ROLE_TO_FIELD.items()}

ROLE_FIELDS = tuple(ROLE_TO_FIELD.values())


def raci_row_to_dict(row):
    return {
        "id": row.id,
        "projectId": row.project_id,
        "title": row.title,
        "taskId": row.task_id,
        "sortOrder": row.sort_order,
    }


def raci_assignment_to_dict(assignment):
    return {
        "id": assignment.id,
        "rowId": assignment.row_id,
        "userId": assignment.user_id,
        "role": assignment.role,
    }


def _empty_role_buckets():
    return {field: [] for field in ROLE_FIELDS}


def raci_row_matrix_entry(row, assignments_for_row, users_by_id):
    """Row payload: task title plus name lists and user id lists per RACI column."""
    names = _empty_role_buckets()
    user_ids = {f"{field}UserIds": [] for field in ROLE_FIELDS}

    for assignment in assignments_for_row:
        field = ROLE_TO_FIELD.get(assignment.role)
        if not field:
            continue
        user = users_by_id.get(assignment.user_id)
        if not user:
            continue
        names[field].append(user.name)
        user_ids[f"{field}UserIds"].append(user.id)

    return {
        **raci_row_to_dict(row),
        "task": row.title,
        **names,
        **user_ids,
    }


def matrix_payload(project, rows, members, assignments, can_edit):
    users_by_id = {m.id: m for m in members}
    by_row = defaultdict(list)
    for assignment in assignments:
        by_row[assignment.row_id].append(assignment)

    return {
        "projectId": project.id,
        "canEdit": can_edit,
        "rows": [
            raci_row_matrix_entry(row, by_row.get(row.id, []), users_by_id) for row in rows
        ],
        "members": [user_to_dict(u, include_permissions=False) for u in members],
        "roleLegend": [
            {"code": "R", "label": "Responsible", "field": "responsible"},
            {"code": "A", "label": "Accountable", "field": "accountable"},
            {"code": "C", "label": "Consulted", "field": "consulted"},
            {"code": "I", "label": "Informed", "field": "informed"},
        ],
    }
