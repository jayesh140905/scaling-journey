/** URL search-param keys used for Tasks tab drill-down from Analytics. */
export const TASK_FILTER_PARAM_KEYS = [
    "status",
    "type",
    "priority",
    "assignee",
    "overdue",
    "active",
];

export const EMPTY_TASK_FILTERS = {
    status: "",
    type: "",
    priority: "",
    assignee: "",
    overdue: false,
    active: false,
};

export function parseTaskFiltersFromSearchParams(searchParams) {
    return {
        status: searchParams.get("status") || "",
        type: searchParams.get("type") || "",
        priority: searchParams.get("priority") || "",
        assignee: searchParams.get("assignee") || "",
        overdue: searchParams.get("overdue") === "true",
        active: searchParams.get("active") === "true",
    };
}

export function applyTaskFiltersToSearchParams(searchParams, filters) {
    const next = new URLSearchParams(searchParams);
    for (const key of TASK_FILTER_PARAM_KEYS) {
        next.delete(key);
    }
    if (filters.status) next.set("status", filters.status);
    if (filters.type) next.set("type", filters.type);
    if (filters.priority) next.set("priority", filters.priority);
    if (filters.assignee) next.set("assignee", filters.assignee);
    if (filters.overdue) next.set("overdue", "true");
    if (filters.active) next.set("active", "true");
    return next;
}

export function taskMatchesFilters(task, filters, now = new Date()) {
    const { status, type, priority, assignee, overdue, active } = filters;

    if (overdue) {
        if (!(new Date(task.due_date) < now && task.status !== "DONE")) return false;
    }
    if (active && task.status !== "IN_PROGRESS") return false;
    if (status && task.status !== status) return false;
    if (type && task.type !== type) return false;
    if (priority && task.priority !== priority) return false;
    if (assignee) {
        const names = [
            ...(task.assignees || []).map((u) => u?.name),
            task.assignee?.name,
        ].filter(Boolean);
        if (!names.includes(assignee)) return false;
    }

    return true;
}

export function hasActiveTaskFilters(filters) {
    return (
        Boolean(filters.status) ||
        Boolean(filters.type) ||
        Boolean(filters.priority) ||
        Boolean(filters.assignee) ||
        filters.overdue ||
        filters.active
    );
}
