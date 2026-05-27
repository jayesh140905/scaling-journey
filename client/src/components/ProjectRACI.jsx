import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Search, Trash2, Loader2, Info } from "lucide-react";
import { useSelector } from "react-redux";
import {
    createRaciRow,
    deleteRaciRow,
    getRaciMatrix,
    setRaciAssignment,
} from "../api/client";
import { isReadOnly } from "../utils/permissions";
import {
    RACI_BADGE_CLASS,
    RACI_LABELS,
    RACI_ROLES,
    assignmentKey,
} from "../utils/raci";

function RaciBadge({ role }) {
    if (!role) return <span className="text-zinc-400 text-xs">—</span>;
    return (
        <span
            title={RACI_LABELS[role]}
            className={`inline-flex items-center justify-center min-w-[1.75rem] px-2 py-0.5 rounded-md text-xs font-semibold border ${RACI_BADGE_CLASS[role]}`}
        >
            {role}
        </span>
    );
}

export default function ProjectRACI({ projectId, simplified = false }) {
    const authUser = useSelector((state) => state.auth.user);
    const readOnly = isReadOnly(authUser);

    const [matrix, setMatrix] = useState(null);
    const [loading, setLoading] = useState(true);
    const [rowSearch, setRowSearch] = useState("");
    const [memberSearch, setMemberSearch] = useState("");
    const [newRowTitle, setNewRowTitle] = useState("");
    const [addingRow, setAddingRow] = useState(false);
    const [savingCell, setSavingCell] = useState(null);

    const loadMatrix = useCallback(async () => {
        if (!projectId) return;
        setLoading(true);
        try {
            const data = await getRaciMatrix(projectId);
            setMatrix(data);
        } catch (e) {
            toast.error(e.message || "Failed to load RACI matrix");
            setMatrix(null);
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        loadMatrix();
    }, [loadMatrix]);

    const canEdit = matrix?.canEdit && !readOnly;

    const assignmentMap = useMemo(() => {
        const map = {};
        for (const a of matrix?.assignments || []) {
            map[assignmentKey(a.rowId, a.userId)] = a.role;
        }
        return map;
    }, [matrix?.assignments]);

    const filteredRows = useMemo(() => {
        const q = rowSearch.trim().toLowerCase();
        const rows = matrix?.rows || [];
        if (!q) return rows;
        return rows.filter((r) => r.title.toLowerCase().includes(q));
    }, [matrix?.rows, rowSearch]);

    const filteredMembers = useMemo(() => {
        const q = memberSearch.trim().toLowerCase();
        const members = matrix?.members || [];
        if (!q) return members;
        return members.filter(
            (m) =>
                m.name?.toLowerCase().includes(q) || m.email?.toLowerCase().includes(q)
        );
    }, [matrix?.members, memberSearch]);

    const handleAddRow = async (e) => {
        e.preventDefault();
        if (!newRowTitle.trim() || !canEdit) return;
        setAddingRow(true);
        try {
            await createRaciRow(projectId, { title: newRowTitle.trim() });
            setNewRowTitle("");
            toast.success("Row added");
            await loadMatrix();
        } catch (err) {
            toast.error(err.message || "Failed to add row");
        } finally {
            setAddingRow(false);
        }
    };

    const handleDeleteRow = async (rowId) => {
        if (!canEdit || !window.confirm("Remove this RACI row?")) return;
        try {
            await deleteRaciRow(projectId, rowId);
            toast.success("Row removed");
            await loadMatrix();
        } catch (err) {
            toast.error(err.message || "Failed to delete row");
        }
    };

    const handleCellChange = async (rowId, userId, role) => {
        if (!canEdit) return;
        const key = assignmentKey(rowId, userId);
        setSavingCell(key);
        try {
            await setRaciAssignment(projectId, { rowId, userId, role: role || "" });
            setMatrix((prev) => {
                if (!prev) return prev;
                const assignments = prev.assignments.filter(
                    (a) => !(a.rowId === rowId && a.userId === userId)
                );
                if (role) assignments.push({ rowId, userId, role });
                return { ...prev, assignments };
            });
        } catch (err) {
            toast.error(err.message || "Failed to save");
            await loadMatrix();
        } finally {
            setSavingCell(null);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-16 text-zinc-500">
                <Loader2 className="size-6 animate-spin mr-2" />
                Loading RACI matrix…
            </div>
        );
    }

    if (!matrix) {
        return (
            <p className="text-sm text-zinc-500 py-8 text-center">Could not load RACI matrix.</p>
        );
    }

    return (
        <div className="space-y-4">
            {/* Legend */}
            <div className="flex flex-wrap items-start gap-3 p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/50">
                <Info className="size-4 text-zinc-500 shrink-0 mt-0.5" />
                <div className="flex flex-wrap gap-3 text-xs">
                    {RACI_ROLES.map((code) => (
                        <span key={code} className="flex items-center gap-1.5">
                            <RaciBadge role={code} />
                            <span className="text-zinc-600 dark:text-zinc-400">{RACI_LABELS[code]}</span>
                        </span>
                    ))}
                </div>
                {readOnly && (
                    <span className="text-xs text-amber-600 dark:text-amber-400 ml-auto">
                        View only
                    </span>
                )}
                {!readOnly && !canEdit && (
                    <span className="text-xs text-zinc-500 ml-auto">Read-only (Developer)</span>
                )}
            </div>

            {/* Filters */}
            {!simplified && (
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-zinc-400" />
                        <input
                            type="search"
                            placeholder="Search tasks / modules…"
                            value={rowSearch}
                            onChange={(e) => setRowSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900"
                        />
                    </div>
                    <div className="relative flex-1 sm:max-w-xs">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-zinc-400" />
                        <input
                            type="search"
                            placeholder="Search team members…"
                            value={memberSearch}
                            onChange={(e) => setMemberSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900"
                        />
                    </div>
                </div>
            )}

            {/* Add row */}
            {canEdit && !simplified && (
                <form onSubmit={handleAddRow} className="flex flex-col sm:flex-row gap-2">
                    <input
                        type="text"
                        value={newRowTitle}
                        onChange={(e) => setNewRowTitle(e.target.value)}
                        placeholder="New module / feature / task name"
                        className="flex-1 px-3 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900"
                        required
                    />
                    <button
                        type="submit"
                        disabled={addingRow}
                        className="flex items-center justify-center gap-2 px-4 py-2 text-sm rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white disabled:opacity-50"
                    >
                        <Plus className="size-4" />
                        {addingRow ? "Adding…" : "Add row"}
                    </button>
                </form>
            )}

            {/* Matrix table */}
            <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                <table className="min-w-full text-sm border-collapse">
                    <thead>
                        <tr className="bg-zinc-100 dark:bg-zinc-900/80">
                            <th className="sticky left-0 z-10 bg-zinc-100 dark:bg-zinc-900 px-4 py-3 text-left font-medium text-zinc-700 dark:text-zinc-300 min-w-[180px] border-b border-r border-zinc-200 dark:border-zinc-800">
                                Task / Module
                            </th>
                            {filteredMembers.map((m) => (
                                <th
                                    key={m.id}
                                    className="px-2 py-3 text-center font-medium text-zinc-600 dark:text-zinc-400 min-w-[88px] border-b border-zinc-200 dark:border-zinc-800"
                                    title={m.email}
                                >
                                    <span className="block truncate max-w-[100px] mx-auto text-xs">
                                        {m.name?.split(" ")[0] || m.email}
                                    </span>
                                </th>
                            ))}
                            {canEdit && (
                                <th className="w-10 border-b border-zinc-200 dark:border-zinc-800" />
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {filteredRows.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={filteredMembers.length + (canEdit ? 2 : 1)}
                                    className="px-4 py-10 text-center text-zinc-500"
                                >
                                    No rows yet.{" "}
                                    {canEdit ? "Add a row or create tasks in this project." : ""}
                                </td>
                            </tr>
                        ) : (
                            filteredRows.map((row) => (
                                <tr
                                    key={row.id}
                                    className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40 transition-colors"
                                >
                                    <td className="sticky left-0 z-10 bg-white dark:bg-zinc-950 px-4 py-2.5 font-medium text-zinc-800 dark:text-zinc-200 border-r border-b border-zinc-100 dark:border-zinc-800">
                                        {row.title}
                                    </td>
                                    {filteredMembers.map((m) => {
                                        const key = assignmentKey(row.id, m.id);
                                        const value = assignmentMap[key] || "";
                                        const busy = savingCell === key;
                                        return (
                                            <td
                                                key={m.id}
                                                className="px-1 py-2 text-center border-b border-zinc-100 dark:border-zinc-800"
                                            >
                                                {canEdit ? (
                                                    <select
                                                        value={value}
                                                        disabled={busy}
                                                        onChange={(e) =>
                                                            handleCellChange(
                                                                row.id,
                                                                m.id,
                                                                e.target.value
                                                            )
                                                        }
                                                        className="w-full max-w-[4rem] mx-auto text-xs rounded-md border border-zinc-200 dark:border-zinc-700 dark:bg-zinc-900 py-1 text-center cursor-pointer hover:border-blue-400 transition-colors"
                                                        title={`${RACI_LABELS[value] || "Unset"} — ${m.name}`}
                                                    >
                                                        <option value="">—</option>
                                                        {RACI_ROLES.map((r) => (
                                                            <option key={r} value={r}>
                                                                {r}
                                                            </option>
                                                        ))}
                                                    </select>
                                                ) : (
                                                    <RaciBadge role={value} />
                                                )}
                                            </td>
                                        );
                                    })}
                                    {canEdit && (
                                        <td className="px-2 py-2 border-b border-zinc-100 dark:border-zinc-800">
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteRow(row.id)}
                                                className="p-1.5 rounded text-red-500 hover:bg-red-500/10"
                                                title="Delete row"
                                            >
                                                <Trash2 className="size-3.5" />
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {simplified && (
                <p className="text-xs text-zinc-500 text-center">
                    Simplified view — contact your project lead to change assignments.
                </p>
            )}
        </div>
    );
}
