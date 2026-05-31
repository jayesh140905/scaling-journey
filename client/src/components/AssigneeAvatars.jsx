import { getTaskAssignees, userInitials } from "../utils/taskAssignees";

export default function AssigneeAvatars({ task, max = 4, size = "sm" }) {
    const assignees = getTaskAssignees(task);
    const dim = size === "sm" ? "size-5" : "size-6";
    const text = size === "sm" ? "text-[9px]" : "text-[10px]";

    if (assignees.length === 0) {
        return <span className="text-zinc-400 text-xs">Unassigned</span>;
    }

    const shown = assignees.slice(0, max);
    const extra = assignees.length - shown.length;

    return (
        <div className="flex items-center -space-x-1.5" title={assignees.map((u) => u.name || u.email).join(", ")}>
            {shown.map((u) =>
                u.image ? (
                    <img
                        key={u.id}
                        src={u.image}
                        alt={u.name || ""}
                        className={`${dim} rounded-full ring-2 ring-white dark:ring-zinc-950 object-cover`}
                    />
                ) : (
                    <span
                        key={u.id}
                        className={`${dim} rounded-full ring-2 ring-white dark:ring-zinc-950 flex items-center justify-center font-semibold text-white ${text}`}
                        style={{
                            backgroundColor: u.avatar_color?.startsWith("#")
                                ? u.avatar_color
                                : "#71717a",
                        }}
                    >
                        {userInitials(u)}
                    </span>
                )
            )}
            {extra > 0 && (
                <span
                    className={`${dim} rounded-full ring-2 ring-white dark:ring-zinc-950 flex items-center justify-center bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200 ${text} font-medium`}
                >
                    +{extra}
                </span>
            )}
        </div>
    );
}
