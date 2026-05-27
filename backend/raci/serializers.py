from raci.models import RACIAssignment, RACIRow
from users.serializers import user_to_dict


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


def matrix_payload(project, rows, members, assignments, can_edit):
    return {
        "projectId": project.id,
        "canEdit": can_edit,
        "rows": [raci_row_to_dict(r) for r in rows],
        "members": [user_to_dict(u, include_permissions=False) for u in members],
        "assignments": [raci_assignment_to_dict(a) for a in assignments],
        "roleLegend": [
            {"code": "R", "label": "Responsible"},
            {"code": "A", "label": "Accountable"},
            {"code": "C", "label": "Consulted"},
            {"code": "I", "label": "Informed"},
        ],
    }
