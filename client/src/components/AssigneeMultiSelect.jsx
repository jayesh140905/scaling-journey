import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Loader2, Search, X } from "lucide-react";
import { assigneeLabel } from "../utils/assignees";
import { userInitials } from "../utils/taskAssignees";

function AssigneeChip({ user, onRemove, disabled }) {
    const img = user.image;
    const initials = userInitials(user);
    const bgColor = user.avatar_color?.startsWith("#") ? user.avatar_color : "#71717a";

    return (
        <span
            className="inline-flex items-center gap-1 max-w-full rounded-md bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-zinc-800 dark:text-zinc-200"
            title={assigneeLabel(user)}
        >
            {img ? (
                <img src={img} alt="" className="size-4 rounded-full shrink-0 object-cover" />
            ) : (
                <span
                    className="size-4 rounded-full shrink-0 flex items-center justify-center text-[9px] font-semibold text-white"
                    style={{ backgroundColor: bgColor }}
                >
                    {initials}
                </span>
            )}
            <span className="truncate max-w-[100px] text-xs">{user.name || user.email}</span>
            {!disabled && onRemove && (
                <button
                    type="button"
                    onClick={onRemove}
                    className="shrink-0 rounded p-0.5 text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                    aria-label={`Remove ${user.name || user.email}`}
                >
                    <X className="size-3" />
                </button>
            )}
        </span>
    );
}

export default function AssigneeMultiSelect({
    users = [],
    selectedIds = [],
    onChange,
    disabled = false,
    busy = false,
    loading = false,
    placeholder = "Add assignee…",
    emptyLabel = "Unassigned",
}) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const containerRef = useRef(null);

    useEffect(() => {
        const onPointerDown = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", onPointerDown);
        return () => document.removeEventListener("mousedown", onPointerDown);
    }, []);

    const selectedSet = useMemo(() => new Set(selectedIds.map(Number)), [selectedIds]);

    const selectedUsers = useMemo(
        () => users.filter((u) => selectedSet.has(Number(u.id))),
        [users, selectedSet]
    );

    const options = useMemo(() => {
        const q = search.trim().toLowerCase();
        const available = users.filter((u) => !selectedSet.has(Number(u.id)));
        if (!q) return available;
        return available.filter((u) => {
            const role = (u.roleLabel || u.role || "").toLowerCase();
            return (
                u.name?.toLowerCase().includes(q) ||
                u.email?.toLowerCase().includes(q) ||
                role.includes(q)
            );
        });
    }, [users, selectedSet, search]);

    const addUser = (id) => {
        onChange([...selectedIds.map(Number), Number(id)]);
        setSearch("");
    };

    const removeUser = (id) => {
        onChange(selectedIds.map(Number).filter((x) => x !== Number(id)));
    };

    return (
        <div ref={containerRef} className="relative w-full">
            <div
                className={`min-h-[2.5rem] rounded-lg border px-2 py-1.5 text-sm transition-colors ${
                    disabled
                        ? "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50"
                        : "border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/30"
                } ${busy ? "opacity-60" : ""}`}
            >
                <div className="flex flex-wrap gap-1 items-center">
                    {selectedUsers.length === 0 && (
                        <span className="text-xs text-zinc-400 px-1">{emptyLabel}</span>
                    )}
                    {selectedUsers.map((u) => (
                        <AssigneeChip
                            key={u.id}
                            user={u}
                            disabled={disabled}
                            onRemove={disabled ? null : () => removeUser(u.id)}
                        />
                    ))}
                    {!disabled && (
                        <button
                            type="button"
                            disabled={busy || loading || users.length === 0}
                            onClick={() => setOpen((v) => !v)}
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 disabled:opacity-50"
                        >
                            {busy || loading ? (
                                <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                                <>
                                    <span>{placeholder}</span>
                                    <ChevronDown
                                        className={`size-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
                                    />
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>

            {open && !disabled && (
                <div className="absolute z-30 mt-1 w-full min-w-[240px] rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg">
                    <div className="p-2 border-b border-zinc-100 dark:border-zinc-800">
                        <div className="relative">
                            <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-3.5 text-zinc-400" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by name or role…"
                                className="w-full pl-8 pr-2 py-1.5 text-sm rounded-md border border-zinc-200 dark:border-zinc-700 dark:bg-zinc-950"
                                autoFocus
                            />
                        </div>
                    </div>
                    <ul className="max-h-48 overflow-y-auto py-1">
                        {options.length === 0 ? (
                            <li className="px-3 py-2 text-xs text-zinc-500 text-center">
                                No assignees found
                            </li>
                        ) : (
                            options.map((u) => (
                                <li key={u.id}>
                                    <button
                                        type="button"
                                        onClick={() => addUser(u.id)}
                                        className="w-full px-3 py-2 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800"
                                    >
                                        <span className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                                            {u.name || u.email}
                                        </span>
                                        <span className="block text-xs text-zinc-500">
                                            {assigneeLabel(u)}
                                        </span>
                                    </button>
                                </li>
                            ))
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
}
