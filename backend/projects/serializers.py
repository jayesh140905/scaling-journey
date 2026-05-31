from users.serializers import user_to_dict


def project_member_to_dict(member):
    return {
        "id": member.id,
        "userId": member.user_id,
        "projectId": member.project_id,
        "user": user_to_dict(member.user),
    }


def project_to_dict(project, include_tasks=True, include_members=True):
    data = {
        "id": project.id,
        "title": project.title,
        "name": project.title,
        "description": project.description,
        "status": project.status,
        "priority": project.priority,
        "progress": project.progress,
        "team_lead": str(project.team_lead_id) if project.team_lead_id else None,
        "start_date": project.start_date.isoformat() if project.start_date else None,
        "end_date": project.end_date.isoformat() if project.end_date else None,
        "createdAt": project.created_at.isoformat(),
        "updatedAt": project.updated_at.isoformat(),
        "created_at": project.created_at.isoformat(),
    }
    if include_members:
        data["members"] = [
            project_member_to_dict(m)
            for m in project.members.select_related("user").all()
        ]
        data["team_members"] = [m.user.email for m in project.members.select_related("user").all()]
    if include_tasks:
        from tasks.serializers import task_to_dict

        data["tasks"] = [
            task_to_dict(t, include_comments=False)
            for t in project.tasks.prefetch_related("assignees").all()
        ]
    return data
