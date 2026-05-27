import { useEffect, useState } from "react";
import { Mail, UserPlus } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { getUsers, updateProject } from "../api/client";
import { normalizeProject } from "../api/normalize";
import { updateProject as updateProjectInStore } from "../features/workspaceSlice";

const AddProjectMember = ({ isDialogOpen, setIsDialogOpen }) => {
    const dispatch = useDispatch();
    const [searchParams] = useSearchParams();
    const id = searchParams.get("id");

    const currentWorkspace = useSelector((state) => state.workspace?.currentWorkspace || null);
    const project = currentWorkspace?.projects?.find((p) => String(p.id) === String(id));

    const existingEmails =
        project?.members?.map((m) => m.user?.email).filter(Boolean) ||
        project?.team_members ||
        [];

    const [email, setEmail] = useState("");
    const [isAdding, setIsAdding] = useState(false);
    const [availableUsers, setAvailableUsers] = useState([]);

    useEffect(() => {
        if (!isDialogOpen) return;
        getUsers()
            .then((users) => setAvailableUsers(users))
            .catch(() => setAvailableUsers([]));
    }, [isDialogOpen]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!project || !email) return;

        setIsAdding(true);
        try {
            const team_members = [...new Set([...existingEmails, email])];
            const updated = await updateProject(project.id, {
                team_members,
                member_emails: team_members,
            });
            dispatch(updateProjectInStore(normalizeProject(updated)));
            toast.success("Member added to project");
            setIsDialogOpen(false);
            setEmail("");
        } catch (err) {
            toast.error(err.message || "Failed to add member");
        } finally {
            setIsAdding(false);
        }
    };

    if (!isDialogOpen) return null;

    const candidates = (availableUsers.length ? availableUsers : currentWorkspace?.members?.map((m) => m.user) || [])
        .filter((u) => u && !existingEmails.includes(u.email));

    return (
        <div className="fixed inset-0 bg-black/20 dark:bg-black/50 backdrop-blur flex items-center justify-center z-50">
            <div className="bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl p-6 w-full max-w-md text-zinc-900 dark:text-zinc-200">
                <div className="mb-4">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <UserPlus className="size-5" /> Add Member to Project
                    </h2>
                    {project && (
                        <p className="text-sm text-zinc-700 dark:text-zinc-400">
                            Project:{" "}
                            <span className="text-blue-600 dark:text-blue-400">{project.name}</span>
                        </p>
                    )}
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Team member</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 w-4 h-4" />
                            <select
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="pl-10 mt-1 w-full rounded border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 text-sm py-2"
                                required
                            >
                                <option value="">Select a member</option>
                                {candidates.map((u) => (
                                    <option key={u.id} value={u.email}>
                                        {u.name} ({u.email})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={() => setIsDialogOpen(false)}
                            className="px-5 py-2 text-sm rounded border border-zinc-300 dark:border-zinc-700"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isAdding || !project}
                            className="px-5 py-2 text-sm rounded bg-gradient-to-br from-blue-500 to-blue-600 text-white disabled:opacity-50"
                        >
                            {isAdding ? "Adding..." : "Add Member"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddProjectMember;
