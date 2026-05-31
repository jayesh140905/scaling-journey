from users.serializers import user_to_dict


def task_to_dict(task, include_comments=True):
    assignee_users = list(task.assignees.all())
    primary = assignee_users[0] if assignee_users else None

    data = {
        "id": task.id,
        "projectId": task.project_id,
        "title": task.title,
        "description": task.description,
        "type": task.type,
        "priority": task.priority,
        "status": task.status,
        "assigneeIds": [u.id for u in assignee_users],
        "assignees": [user_to_dict(u, include_permissions=False) for u in assignee_users],
        "assigneeId": primary.id if primary else None,
        "assignee": user_to_dict(primary),
        "due_date": task.due_date.isoformat() if task.due_date else None,
        "createdAt": task.created_at.isoformat(),
        "updatedAt": task.updated_at.isoformat(),
        "created_at": task.created_at.isoformat(),
    }
    if include_comments:
        from comments.serializers import comment_to_dict

        data["comments"] = [
            comment_to_dict(c) for c in task.comments.select_related("user").all()
        ]
    data["subtasks"] = [
        subtask_to_dict(s) for s in task.subtasks.select_related("assignee").all()
    ]
    return data


def subtask_to_dict(subtask):
    return {
        "id": subtask.id,
        "taskId": subtask.task_id,
        "title": subtask.title,
        "description": subtask.description,
        "status": subtask.status,
        "assigneeId": subtask.assignee_id,
        "assignee": user_to_dict(subtask.assignee),
        "createdAt": subtask.created_at.isoformat(),
        "updatedAt": subtask.updated_at.isoformat(),
    }
