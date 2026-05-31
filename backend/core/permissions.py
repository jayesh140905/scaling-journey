"""
Role-based access control (RBAC) for the project management API.

Hierarchy (highest → lowest):
  SuperAdmin > Project Lead > Developer > Client

Attach checks in views via core.rbac decorators; middleware only ensures login.
"""

from django.db.models import Q

from projects.models import Project, ProjectMember
from tasks.models import Task
from users.models import User, UserRole

# Users who may be assigned to tasks (not Client)
TASK_ASSIGNEE_ROLES = frozenset(
    {UserRole.DEVELOPER, UserRole.PROJECT_LEAD, UserRole.SUPERADMIN}
)

# Roles a Project Lead may assign (not SuperAdmin or Project Lead)
PROJECT_LEAD_ASSIGNABLE_ROLES = {UserRole.DEVELOPER, UserRole.CLIENT}

# Roles SuperAdmin may assign to others (not another SuperAdmin via API)
SUPERADMIN_ASSIGNABLE_ROLES = {
    UserRole.SUPERADMIN,
    UserRole.PROJECT_LEAD,
    UserRole.DEVELOPER,
    UserRole.CLIENT,
}


def role_rank(role: str) -> int:
    return {
        UserRole.SUPERADMIN: 4,
        UserRole.PROJECT_LEAD: 3,
        UserRole.DEVELOPER: 2,
        UserRole.CLIENT: 1,
    }.get(role, 0)


def is_super_admin(user: User) -> bool:
    return user.role == UserRole.SUPERADMIN


def is_project_lead(user: User) -> bool:
    return user.role == UserRole.PROJECT_LEAD


def is_developer(user: User) -> bool:
    return user.role == UserRole.DEVELOPER


def is_client(user: User) -> bool:
    return user.role == UserRole.CLIENT


def is_read_only(user: User) -> bool:
    return user.role == UserRole.CLIENT


def is_protected_super_admin(user: User) -> bool:
    """SuperAdmin accounts cannot be modified by others."""
    return user.role == UserRole.SUPERADMIN


def user_is_project_member(user: User, project: Project) -> bool:
    if project.team_lead_id == user.id:
        return True
    return ProjectMember.objects.filter(project=project, user=user).exists()


def accessible_project_ids(user: User) -> set[int] | None:
    """
    Return project IDs the user may view, or None meaning all projects (SuperAdmin).
    """
    if is_super_admin(user):
        return None

    ids = set(
        ProjectMember.objects.filter(user=user).values_list("project_id", flat=True)
    )
    ids.update(
        Project.objects.filter(team_lead=user).values_list("id", flat=True)
    )

    if is_developer(user):
        ids.update(
            Task.objects.filter(assignees=user).values_list("project_id", flat=True)
        )

    return ids


def filter_projects_for_user(queryset, user: User):
    ids = accessible_project_ids(user)
    if ids is None:
        return queryset
    return queryset.filter(id__in=ids)


def can_access_project(user: User, project: Project) -> bool:
    ids = accessible_project_ids(user)
    if ids is None:
        return True
    return project.id in ids


def can_create_project(user: User) -> bool:
    return is_super_admin(user) or is_project_lead(user)


def can_edit_project(user: User, project: Project) -> bool:
    if is_read_only(user):
        return False
    if is_super_admin(user):
        return True
    if is_project_lead(user):
        return can_access_project(user, project)
    return False


def can_delete_project(user: User, project: Project) -> bool:
    return can_edit_project(user, project) and (is_super_admin(user) or is_project_lead(user))


def can_create_task(user: User, project: Project) -> bool:
    if is_read_only(user):
        return False
    if is_super_admin(user) or is_project_lead(user):
        return True
    if is_developer(user):
        return user_is_project_member(user, project)
    return False


def can_edit_task(user: User, task: Task) -> bool:
    if is_read_only(user):
        return False
    if is_super_admin(user):
        return True
    if is_project_lead(user):
        return can_access_project(user, task.project)
    if is_developer(user):
        if task.assignees.filter(pk=user.id).exists():
            return True
        return user_is_project_member(user, task.project)
    return False


def can_assign_tasks(user: User) -> bool:
    return is_super_admin(user) or is_project_lead(user)


def _project_member_user_ids(project: Project) -> set[int]:
    ids = set(
        ProjectMember.objects.filter(project=project).values_list("user_id", flat=True)
    )
    if project.team_lead_id:
        ids.add(project.team_lead_id)
    return ids


def assignable_users_for_project(project: Project, actor: User):
    """
    Users who may be selected as task assignees for this project.
    SuperAdmin: all Developers, Project Leads, and Super Admins.
    Project Lead: project members with assignable roles + all Developers & Project Leads.
    Developer: assignable-role users on the project team only.
    """
    member_ids = _project_member_user_ids(project)
    on_project = Q(id__in=member_ids, role__in=TASK_ASSIGNEE_ROLES)

    if is_super_admin(actor):
        return User.objects.filter(role__in=TASK_ASSIGNEE_ROLES).order_by("name")
    if is_project_lead(actor):
        return (
            User.objects.filter(
                on_project
                | Q(role__in=(UserRole.DEVELOPER, UserRole.PROJECT_LEAD))
            )
            .distinct()
            .order_by("name")
        )
    return User.objects.filter(on_project).order_by("name")


def is_valid_task_assignee(project: Project, actor: User, assignee: User | None) -> bool:
    if assignee is None:
        return True
    if assignee.role not in TASK_ASSIGNEE_ROLES:
        return False
    return assignable_users_for_project(project, actor).filter(pk=assignee.pk).exists()


def can_view_users(user: User) -> bool:
    return is_super_admin(user) or is_project_lead(user)


def can_manage_user(actor: User, target: User) -> bool:
    """Whether actor may update/delete target user."""
    if actor.id == target.id:
        return True
    if is_protected_super_admin(target) and not is_super_admin(actor):
        return False
    if is_super_admin(actor):
        return True
    if is_project_lead(actor):
        return not is_protected_super_admin(target) and target.role != UserRole.PROJECT_LEAD
    return False


def can_assign_role(actor: User, target: User, new_role: str) -> bool:
    """Validate role change to prevent privilege escalation."""
    if is_protected_super_admin(target) and actor.id != target.id:
        return False
    if new_role == UserRole.SUPERADMIN and not is_super_admin(actor):
        return False  # SuperAdmin only via createsuperuser-style seed, not API

    if is_super_admin(actor):
        return new_role in SUPERADMIN_ASSIGNABLE_ROLES or actor.id == target.id

    if is_project_lead(actor):
        if is_protected_super_admin(target) or target.role in (
            UserRole.SUPERADMIN,
            UserRole.PROJECT_LEAD,
        ):
            return False
        return new_role in PROJECT_LEAD_ASSIGNABLE_ROLES

    return False


def can_create_users(actor: User) -> bool:
    return is_super_admin(actor) or is_project_lead(actor)


def can_manage_hierarchy(actor: User) -> bool:
    return is_super_admin(actor) or is_project_lead(actor)


def can_view_activity_logs(actor: User) -> bool:
    return is_super_admin(actor) or is_project_lead(actor)


def can_view_raci(user: User, project: Project) -> bool:
    return can_access_project(user, project)


def can_edit_raci(user: User, project: Project) -> bool:
    if is_read_only(user):
        return False
    if is_super_admin(user):
        return True
    return is_project_lead(user) and can_access_project(user, project)


def permissions_payload(user: User) -> dict:
    """Frontend-friendly permission flags."""
    return {
        "role": user.role,
        "roleLabel": user.get_role_display(),
        "isReadOnly": is_read_only(user),
        "canManageUsers": can_create_users(user),
        "canManageRoles": can_manage_hierarchy(user),
        "canManageHierarchy": is_super_admin(user),
        "canCreateProject": can_create_project(user),
        "canAssignTasks": can_assign_tasks(user),
        "canViewTeam": can_view_users(user),
        "canViewActivityLogs": can_view_activity_logs(user),
        "canUseChatbot": not is_read_only(user),
        "canCreateTask": not is_read_only(user),
        "canEditTask": not is_read_only(user),
        "canEditProject": not is_read_only(user) and (
            is_super_admin(user) or is_project_lead(user)
        ),
    }
