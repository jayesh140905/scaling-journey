/** Normalize single- or multi-assignee task payloads from the API. */

export function getTaskAssignees(task) {
    if (!task) return [];
    if (Array.isArray(task.assignees) && task.assignees.length > 0) {
        return task.assignees.filter(Boolean);
    }
    if (task.assignee) return [task.assignee];
    return [];
}

export function getTaskAssigneeIds(task) {
    if (!task) return [];
    if (Array.isArray(task.assigneeIds) && task.assigneeIds.length > 0) {
        return task.assigneeIds.map(Number);
    }
    if (Array.isArray(task.assignee_ids) && task.assignee_ids.length > 0) {
        return task.assignee_ids.map(Number);
    }
    const single = task.assigneeId ?? task.assignee_id;
    return single != null ? [Number(single)] : [];
}

export function taskHasAssignee(task, userId) {
    return getTaskAssigneeIds(task).some((id) => String(id) === String(userId));
}

export function taskAssigneeNames(task) {
    return getTaskAssignees(task).map((u) => u.name || u.email).filter(Boolean);
}

export function formatAssigneeList(task, max = 3) {
    const names = taskAssigneeNames(task);
    if (names.length === 0) return "Unassigned";
    if (names.length <= max) return names.join(", ");
    return `${names.slice(0, max).join(", ")} +${names.length - max}`;
}

export function userAvatarSrc(user) {
    if (!user) return "";
    if (user.image) return user.image;
    return "";
}

export function userInitials(user) {
    if (!user) return "?";
    if (user.avatar_initials) return user.avatar_initials;
    const name = user.name || user.email || "";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (name[0] || "?").toUpperCase();
}
