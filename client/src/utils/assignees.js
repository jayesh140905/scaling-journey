/** Roles allowed as task assignees (matches backend TASK_ASSIGNEE_ROLES). */
export const TASK_ASSIGNEE_ROLES = ["DEVELOPER", "PROJECT_LEAD", "SUPERADMIN"];

export function filterAssignableUsers(users) {
    if (!Array.isArray(users)) return [];
    return users.filter((u) => u && TASK_ASSIGNEE_ROLES.includes(u.role));
}

export function assigneeLabel(user) {
    if (!user) return "";
    const role = user.roleLabel || user.role;
    return role ? `${user.name || user.email} (${role})` : user.name || user.email;
}

/** Merge API assignees with project member users (dedupe by id). */
export function mergeAssigneeLists(...lists) {
    const byId = new Map();
    for (const list of lists) {
        for (const u of filterAssignableUsers(list)) {
            if (u?.id != null) byId.set(String(u.id), u);
        }
    }
    return [...byId.values()].sort((a, b) =>
        (a.name || a.email || "").localeCompare(b.name || b.email || "")
    );
}

export function membersToUsers(members) {
    if (!Array.isArray(members)) return [];
    return members.map((m) => m?.user).filter(Boolean);
}
