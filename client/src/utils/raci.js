/** RACI role display config (matches backend RACIRole). */
export const RACI_ROLES = ["R", "A", "C", "I"];

export const RACI_BADGE_CLASS = {
    R: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/40",
    A: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/40",
    C: "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40",
    I: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40",
};

export const RACI_LABELS = {
    R: "Responsible",
    A: "Accountable",
    C: "Consulted",
    I: "Informed",
};

/** Fixed matrix columns (role code + API field keys). */
export const RACI_COLUMNS = [
    { role: "R", field: "responsible", label: "Responsible", short: "R" },
    { role: "A", field: "accountable", label: "Accountable", short: "A" },
    { role: "C", field: "consulted", label: "Consulted", short: "C" },
    { role: "I", field: "informed", label: "Informed", short: "I" },
];

export function userIdsField(field) {
    return `${field}UserIds`;
}

export function buildRowAssignmentsPayload(row, overrides = {}) {
    const payload = {};
    for (const { field } of RACI_COLUMNS) {
        const key = userIdsField(field);
        payload[field] = overrides[field] ?? row[key] ?? [];
    }
    return payload;
}
