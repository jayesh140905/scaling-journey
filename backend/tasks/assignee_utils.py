"""Helpers for multi-assignee tasks (parsing API input, validation)."""

from core.permissions import is_valid_task_assignee
from core.utils import parse_int
from users.models import User


def parse_assignee_ids_from_body(data) -> list[int] | None:
    """
    Parse assignee user ids from request JSON.
    Supports assigneeIds[], assignees[], and legacy single assigneeId.
    Returns None if invalid list payload.
    """
    if not isinstance(data, dict):
        return []

    if "assigneeIds" in data or "assignee_ids" in data:
        raw = data.get("assigneeIds") if "assigneeIds" in data else data.get("assignee_ids")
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

    if "assignees" in data:
        raw = data.get("assignees")
        if raw is None:
            return []
        if not isinstance(raw, list):
            return None
        ids = []
        for item in raw:
            if isinstance(item, dict):
                uid = parse_int(item.get("id"))
            else:
                uid = parse_int(item)
            if uid is None:
                return None
            ids.append(uid)
        return list(dict.fromkeys(ids))

    if "assignee" in data or "assigneeId" in data or "assignee_id" in data:
        uid = parse_int(
            data.get("assignee") or data.get("assigneeId") or data.get("assignee_id")
        )
        return [uid] if uid else []

    return []


def assignee_ids_requested(data) -> bool:
    if not isinstance(data, dict):
        return False
    return any(
        k in data
        for k in ("assignee", "assigneeId", "assignee_id", "assigneeIds", "assignee_ids", "assignees")
    )


def resolve_assignee_users(project, actor, assignee_ids: list[int]):
    """
    Validate and return User instances for assignee_ids.
    Returns (users, error_message).
    """
    users = []
    for uid in assignee_ids:
        user = User.objects.filter(pk=uid).first()
        if not user:
            return None, f"User {uid} not found"
        if not is_valid_task_assignee(project, actor, user):
            return None, "Selected user cannot be assigned to tasks in this project"
        users.append(user)
    return users, None


def set_task_assignees(task, users) -> None:
    task.assignees.set(users)
