/**
 * Frontend permission helpers — mirror backend flags from user.permissions.
 * Always enforce on the server; this is for UI only.
 */

export function getPermissions(user) {
    return user?.permissions || {};
}

export function can(user, key) {
    return Boolean(getPermissions(user)[key]);
}

export function isReadOnly(user) {
    return user?.role === "CLIENT" || can(user, "isReadOnly");
}

export function roleBadgeClass(role) {
    const map = {
        SUPERADMIN: "bg-purple-500/20 text-purple-400 border-purple-500/30",
        PROJECT_LEAD: "bg-blue-500/20 text-blue-400 border-blue-500/30",
        DEVELOPER: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
        CLIENT: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    };
    return map[role] || "bg-zinc-500/20 text-zinc-400";
}
