from core.permissions import permissions_payload
from users.models import User


def user_to_dict(user, include_projects=False, include_permissions=True):
    if user is None:
        return None
    data = {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "roleLabel": user.get_role_display(),
        "avatar_initials": user.avatar_initials,
        "avatar_color": user.avatar_color,
        "image": user.image or "",
        "createdAt": user.created_at.isoformat(),
        "updatedAt": user.updated_at.isoformat(),
    }
    if include_permissions:
        data["permissions"] = permissions_payload(user)
    if include_projects:
        from projects.serializers import project_to_dict

        data["projects"] = [
            project_to_dict(p, include_tasks=False, include_members=False)
            for p in user.projects.all()
        ]
    return data
