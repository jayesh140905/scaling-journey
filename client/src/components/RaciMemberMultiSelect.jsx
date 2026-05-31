import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Loader2, Search, X } from "lucide-react";

export default function RaciMemberMultiSelect({
    members = [],
    selectedIds = [],
    onChange,
    disabled = false,
    busy = false,
    placeholder = "Add member…",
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

    const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

    const selectedMembers = useMemo(
        () => members.filter((m) => selectedSet.has(m.id)),
        [members, selectedSet]
    );

    const options = useMemo(() => {
        const q = search.trim().toLowerCase();
        const available = members.filter((m) => !selectedSet.has(m.id));
        if (!q) return available;
        return available.filter(
            (m) =>
                m.name?.toLowerCase().includes(q) || m.email?.toLowerCase().includes(q)
        );
    }, [members, selectedSet, search]);

    const addMember = (id) => {
        onChange([...selectedIds, id]);
        setSearch("");
    };

    const removeMember = (id) => {
        onChange(selectedIds.filter((x) => x !== id));
    };

    return (
        <div ref={containerRef} className="relative w-full min-w-[160px]">
            <div
                className={`min-h-[2.25rem] rounded-lg border px-2 py-1.5 text-xs transition-colors ${
                    disabled
                        ? "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50"
                        : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/30"
                } ${busy ? "opacity-60" : ""}`}
            >
                <div className="flex flex-wrap gap-1">
                    {selectedMembers.map((m) => (
                        <span
                            key={m.id}
                            className="inline-flex items-center gap-0.5 max-w-full rounded-md bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-zinc-800 dark:text-zinc-200"
                            title={m.email}
                        >
                            <span className="truncate max-w-[120px]">
                                {m.name || m.email}
                            </span>
                            {!disabled && (
                                <button
                                    type="button"
                                    onClick={() => removeMember(m.id)}
                                    className="shrink-0 rounded p-0.5 text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-700 hover:text-zinc-800 dark:hover:text-zinc-100"
                                    aria-label={`Remove ${m.name || m.email}`}
                                >
                                    <X className="size-3" />
                                </button>
                            )}
                        </span>
                    ))}
                    {!disabled && (
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => setOpen((v) => !v)}
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                        >
                            {busy ? (
                                <Loader2 className="size-3 animate-spin" />
                            ) : (
                                <>
                                    <span className="truncate">{placeholder}</span>
                                    <ChevronDown
                                        className={`size-3 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
                                    />
                                </>
                            )}
                        </button>
                    )}
                </div>
                {disabled && selectedMembers.length === 0 && (
                    <span className="text-zinc-400">—</span>
                )}
            </div>

            {open && !disabled && (
                <div className="absolute z-20 mt-1 w-full min-w-[200px] rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg">
                    <div className="p-2 border-b border-zinc-100 dark:border-zinc-800">
                        <div className="relative">
                            <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-3 text-zinc-400" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search members…"
                                className="w-full pl-7 pr-2 py-1.5 text-xs rounded-md border border-zinc-200 dark:border-zinc-700 dark:bg-zinc-950"
                                autoFocus
                            />
                        </div>
                    </div>
                    <ul className="max-h-40 overflow-y-auto py-1">
                        {options.length === 0 ? (
                            <li className="px-3 py-2 text-xs text-zinc-500 text-center">
                                No members found
                            </li>
                        ) : (
                            options.map((m) => (
                                <li key={m.id}>
                                    <button
                                        type="button"
                                        onClick={() => addMember(m.id)}
                                        className="w-full px-3 py-2 text-left text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800"
                                    >
                                        <span className="font-medium text-zinc-800 dark:text-zinc-200">
                                            {m.name || m.email}
                                        </span>
                                        {m.name && (
                                            <span className="block text-zinc-500 truncate">
                                                {m.email}
                                            </span>
                                        )}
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
