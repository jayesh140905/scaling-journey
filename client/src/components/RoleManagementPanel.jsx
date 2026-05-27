import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
    assignUserRole,
    getActivityLogs,
    getHierarchyRules,
    getUsers,
} from "../api/client";
import { can } from "../utils/permissions";
import RoleBadge from "./RoleBadge";
import TeamSubNav from "./TeamSubNav";

const INITIAL_ACTIVITY_COUNT = 5;

function formatActivityTime(iso) {
    if (!iso) return "";
    try {
        return format(new Date(iso), "MMM d, yyyy · h:mm a");
    } catch {
        return iso;
    }
}

export default function RoleManagementPanel() {
    const { user: currentUser } = useSelector((state) => state.auth);
    const [users, setUsers] = useState([]);
    const [rules, setRules] = useState(null);
    const [activity, setActivity] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAllActivity, setShowAllActivity] = useState(false);

    const canManage = can(currentUser, "canManageRoles");

    const roleLabelFor = useMemo(() => {
        const map = {};
        for (const r of rules?.roles || []) {
            map[r.value] = r.label;
        }
        return (value) => map[value] || String(value).replace(/_/g, " ");
    }, [rules]);

    useEffect(() => {
        if (!canManage) return;
        Promise.all([getUsers(), getHierarchyRules(), getActivityLogs()])
            .then(([u, r, a]) => {
                setUsers(u);
                setRules(r);
                setActivity(Array.isArray(a) ? a : []);
            })
            .catch((e) => toast.error(e.message))
            .finally(() => setLoading(false));
    }, [canManage]);

    const handleRoleChange = async (userId, role) => {
        try {
            await assignUserRole(userId, role);
            toast.success("Role updated");
            setUsers((prev) =>
                prev.map((u) =>
                    u.id === userId
                        ? { ...u, role, roleLabel: roleLabelFor(role) }
                        : u
                )
            );
        } catch (e) {
            toast.error(e.message);
        }
    };

    const visibleActivity = showAllActivity
        ? activity
        : activity.slice(0, INITIAL_ACTIVITY_COUNT);
    const hasMoreActivity = activity.length > INITIAL_ACTIVITY_COUNT;

    if (!canManage) {
        return (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
                You do not have permission to manage roles.
            </p>
        );
    }

    if (loading) {
        return <p className="text-sm text-zinc-500">Loading roles and activity...</p>;
    }

    return (
        <div className="space-y-8">
            <TeamSubNav />

            <p className="text-sm text-zinc-500 dark:text-zinc-400 -mt-4">
                Assign roles to team members. Super Admin accounts cannot be changed here.
            </p>

            <div>
                <h3 className="text-md font-medium text-zinc-900 dark:text-white mb-3">
                    User roles
                </h3>
                <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-zinc-50 dark:bg-zinc-900 text-zinc-500">
                            <tr>
                                <th className="px-4 py-2">User</th>
                                <th className="px-4 py-2">Current role</th>
                                <th className="px-4 py-2">Change role</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((u) => {
                                const isProtected = u.role === "SUPERADMIN";
                                const isSelf = u.id === currentUser?.id;
                                const assignable = rules?.assignableRoles || [];
                                return (
                                    <tr
                                        key={u.id}
                                        className="border-t border-zinc-100 dark:border-zinc-800"
                                    >
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-zinc-800 dark:text-zinc-200">
                                                {u.name}
                                            </div>
                                            <div className="text-xs text-zinc-500">{u.email}</div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <RoleBadge role={u.role} label={u.roleLabel} />
                                        </td>
                                        <td className="px-4 py-3">
                                            {isProtected ? (
                                                <span className="text-xs text-amber-500">
                                                    Protected account
                                                </span>
                                            ) : (
                                                <select
                                                    disabled={
                                                        isSelf &&
                                                        currentUser?.role !== "SUPERADMIN"
                                                    }
                                                    value={u.role}
                                                    onChange={(e) =>
                                                        handleRoleChange(u.id, e.target.value)
                                                    }
                                                    className="rounded border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 px-2 py-1 text-sm min-w-[10rem]"
                                                >
                                                    {assignable.includes(u.role) && (
                                                        <option value={u.role}>
                                                            {roleLabelFor(u.role)}
                                                        </option>
                                                    )}
                                                    {assignable
                                                        .filter((r) => r !== u.role)
                                                        .map((r) => (
                                                            <option key={r} value={r}>
                                                                {roleLabelFor(r)}
                                                            </option>
                                                        ))}
                                                    {!assignable.includes(u.role) && (
                                                        <option value={u.role}>
                                                            {roleLabelFor(u.role)}
                                                        </option>
                                                    )}
                                                </select>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {can(currentUser, "canViewActivityLogs") && (
                <div>
                    <h3 className="text-md font-medium text-zinc-900 dark:text-white mb-3">
                        Recent history
                    </h3>
                    {activity.length === 0 ? (
                        <p className="text-sm text-zinc-500 py-4 text-center rounded-lg border border-dashed border-zinc-200 dark:border-zinc-800">
                            No activity recorded yet.
                        </p>
                    ) : (
                        <>
                            <ul
                                className={`space-y-2 text-sm transition-all duration-300 ${
                                    showAllActivity ? "" : ""
                                }`}
                            >
                                {visibleActivity.map((log) => (
                                    <li
                                        key={log.id}
                                        className="px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40"
                                    >
                                        <span className="text-zinc-500 dark:text-zinc-400 text-xs block mb-0.5">
                                            {formatActivityTime(log.createdAt)}
                                        </span>
                                        <p className="text-zinc-800 dark:text-zinc-200">
                                            {log.message}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                            {hasMoreActivity && (
                                <button
                                    type="button"
                                    onClick={() => setShowAllActivity((v) => !v)}
                                    className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 transition-colors"
                                >
                                    {showAllActivity ? (
                                        <>
                                            <ChevronUp className="size-4" />
                                            Show less
                                        </>
                                    ) : (
                                        <>
                                            <ChevronDown className="size-4" />
                                            Show more ({activity.length - INITIAL_ACTIVITY_COUNT}{" "}
                                            more)
                                        </>
                                    )}
                                </button>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
