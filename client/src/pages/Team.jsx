import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { UsersIcon, Search, UserPlus, Shield, Activity } from "lucide-react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import InviteMemberDialog from "../components/InviteMemberDialog";
import RoleManagementPanel from "../components/RoleManagementPanel";
import RoleBadge from "../components/RoleBadge";
import TeamSubNav from "../components/TeamSubNav";
import { getUsers } from "../api/client";
import { can } from "../utils/permissions";

const Team = () => {
    const [searchParams] = useSearchParams();
    const tab = searchParams.get("tab") || "members";
    const { user: currentUser } = useSelector((state) => state.auth);
    const currentWorkspace = useSelector((state) => state?.workspace?.currentWorkspace || null);

    const [searchTerm, setSearchTerm] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [users, setUsers] = useState([]);
    const projects = currentWorkspace?.projects || [];
    const tasks = projects.reduce((acc, p) => [...acc, ...(p.tasks || [])], []);

    const canViewTeam = can(currentUser, "canViewTeam");
    const canManage = can(currentUser, "canManageUsers");

    useEffect(() => {
        if (!canViewTeam) return;
        getUsers()
            .then(setUsers)
            .catch((e) => toast.error(e.message));
    }, [canViewTeam]);

    const filteredUsers = users.filter(
        (u) =>
            u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            u.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (!canViewTeam) {
        return (
            <div className="max-w-6xl mx-auto py-12 text-center text-zinc-500">
                Your role does not include team management access.
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                <div>
                    <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-1">
                        {tab === "roles" ? "Roles & access" : "Team"}
                    </h1>
                    <p className="text-gray-500 dark:text-zinc-400 text-sm">
                        {tab === "roles"
                            ? "Assign roles and review recent account activity"
                            : "View members and workspace activity"}
                    </p>
                </div>
                {canManage && tab === "members" && (
                    <>
                        <button
                            onClick={() => setIsDialogOpen(true)}
                            className="flex items-center px-5 py-2 rounded text-sm bg-gradient-to-br from-blue-500 to-blue-600 hover:opacity-90 text-white transition"
                        >
                            <UserPlus className="w-4 h-4 mr-2" /> Add user
                        </button>
                        <InviteMemberDialog
                            isDialogOpen={isDialogOpen}
                            setIsDialogOpen={setIsDialogOpen}
                        />
                    </>
                )}
            </div>

            {tab !== "roles" && <TeamSubNav />}

            {tab === "roles" ? (
                <RoleManagementPanel />
            ) : (
                <>
                    <div className="flex flex-wrap gap-4">
                        <div className="max-sm:w-full dark:bg-gradient-to-br dark:from-zinc-800/70 dark:to-zinc-900/50 border border-gray-300 dark:border-zinc-800 rounded-lg p-6">
                            <div className="flex items-center justify-between gap-8 md:gap-22">
                                <div>
                                    <p className="text-sm text-gray-500 dark:text-zinc-400">Total Members</p>
                                    <p className="text-xl font-bold text-gray-900 dark:text-white">{users.length}</p>
                                </div>
                                <div className="p-3 rounded-xl bg-blue-100 dark:bg-blue-500/10">
                                    <UsersIcon className="size-4 text-blue-500 dark:text-blue-200" />
                                </div>
                            </div>
                        </div>
                        <div className="max-sm:w-full dark:bg-gradient-to-br dark:from-zinc-800/70 dark:to-zinc-900/50 border border-gray-300 dark:border-zinc-800 rounded-lg p-6">
                            <div className="flex items-center justify-between gap-8 md:gap-22">
                                <div>
                                    <p className="text-sm text-gray-500 dark:text-zinc-400">Active Projects</p>
                                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                                        {projects.filter((p) => p.status !== "CANCELLED" && p.status !== "COMPLETED").length}
                                    </p>
                                </div>
                                <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-500/10">
                                    <Activity className="size-4 text-emerald-500 dark:text-emerald-200" />
                                </div>
                            </div>
                        </div>
                        <div className="max-sm:w-full dark:bg-gradient-to-br dark:from-zinc-800/70 dark:to-zinc-900/50 border border-gray-300 dark:border-zinc-800 rounded-lg p-6">
                            <div className="flex items-center justify-between gap-8 md:gap-22">
                                <div>
                                    <p className="text-sm text-gray-500 dark:text-zinc-400">Total Tasks</p>
                                    <p className="text-xl font-bold text-gray-900 dark:text-white">{tasks.length}</p>
                                </div>
                                <div className="p-3 rounded-xl bg-purple-100 dark:bg-purple-500/10">
                                    <Shield className="size-4 text-purple-500 dark:text-purple-200" />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="relative max-w-md">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-zinc-400 size-3" />
                        <input
                            placeholder="Search team members..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-8 w-full text-sm rounded-md border border-gray-300 dark:border-zinc-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-400 py-2 focus:outline-none focus:border-blue-500"
                        />
                    </div>

                    <div className="w-full">
                        {filteredUsers.length === 0 ? (
                            <p className="text-center text-zinc-500 py-8">No users found</p>
                        ) : (
                            <div className="hidden sm:block overflow-x-auto rounded-md border border-gray-200 dark:border-zinc-800">
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-zinc-800">
                                    <thead className="bg-gray-50 dark:bg-zinc-900/50">
                                        <tr>
                                            <th className="px-6 py-2.5 text-left text-sm">Name</th>
                                            <th className="px-6 py-2.5 text-left text-sm">Email</th>
                                            <th className="px-6 py-2.5 text-left text-sm">Role</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200 dark:divide-zinc-800">
                                        {filteredUsers.map((u) => (
                                            <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/50">
                                                <td className="px-6 py-2.5 text-sm text-zinc-800 dark:text-white">
                                                    {u.name}
                                                </td>
                                                <td className="px-6 py-2.5 text-sm text-zinc-500">{u.email}</td>
                                                <td className="px-6 py-2.5">
                                                    <RoleBadge role={u.role} label={u.roleLabel} />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};

export default Team;
