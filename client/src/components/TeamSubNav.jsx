import { NavLink } from "react-router-dom";
import { UsersIcon, Shield } from "lucide-react";
import { useSelector } from "react-redux";
import { can } from "../utils/permissions";

function tabClass(active) {
    return (
        "px-4 py-2.5 text-sm font-medium transition-colors flex items-center gap-2 border-b-2 -mb-px " +
        (active
            ? "border-blue-500 text-blue-600 dark:text-blue-400"
            : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-600")
    );
}

export default function TeamSubNav() {
    const { user } = useSelector((state) => state.auth);
    const showRoles = can(user, "canManageRoles");

    return (
        <nav
            className="flex gap-1 border-b border-zinc-200 dark:border-zinc-800"
            aria-label="Team sections"
        >
            <NavLink
                to="/team"
                className={({ isActive }) => tabClass(isActive)}
                isActive={(_, location) =>
                    location.pathname === "/team" &&
                    !location.search.includes("tab=roles")
                }
            >
                <UsersIcon className="size-4 shrink-0" />
                Team members
            </NavLink>
            {showRoles && (
                <NavLink
                    to="/team?tab=roles"
                    className={({ isActive }) => tabClass(isActive)}
                    isActive={(_, location) =>
                        location.pathname === "/team" &&
                        location.search.includes("tab=roles")
                    }
                >
                    <Shield className="size-4 shrink-0" />
                    Roles & access
                </NavLink>
            )}
        </nav>
    );
}
