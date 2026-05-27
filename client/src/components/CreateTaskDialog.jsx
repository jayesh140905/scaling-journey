import { useState, useEffect } from "react";
import { Calendar as CalendarIcon, Loader2 } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { createTask, getProjectAssignees, getUsers } from "../api/client";
import { normalizeTask } from "../api/normalize";
import { addTask } from "../features/workspaceSlice";
import {
    assigneeLabel,
    filterAssignableUsers,
    membersToUsers,
    mergeAssigneeLists,
} from "../utils/assignees";

export default function CreateTaskDialog({ showCreateTask, setShowCreateTask, projectId }) {
    const dispatch = useDispatch();
    const currentWorkspace = useSelector((state) => state.workspace?.currentWorkspace || null);
    const authUser = useSelector((state) => state.auth?.user);
    const project = currentWorkspace?.projects?.find(
        (p) => String(p.id) === String(projectId)
    );
    const teamMembers = project?.members || [];

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [assigneeOptions, setAssigneeOptions] = useState([]);
    const [assigneeLoading, setAssigneeLoading] = useState(false);
    const [assigneeError, setAssigneeError] = useState(null);
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        type: "TASK",
        status: "TODO",
        priority: "MEDIUM",
        assigneeId: "",
        due_date: "",
    });

    useEffect(() => {
        if (!showCreateTask || !projectId) return;

        const numericId = Number(projectId);
        if (!numericId || Number.isNaN(numericId)) {
            setAssigneeOptions([]);
            setAssigneeError("Invalid project");
            return;
        }

        let cancelled = false;
        setAssigneeLoading(true);
        setAssigneeError(null);

        const load = async () => {
            try {
                const fromApi = await getProjectAssignees(numericId);
                if (cancelled) return;
                setAssigneeOptions(mergeAssigneeLists(fromApi, membersToUsers(teamMembers)));
            } catch (err) {
                if (cancelled) return;
                const memberUsers = filterAssignableUsers(membersToUsers(teamMembers));
                if (memberUsers.length > 0) {
                    setAssigneeOptions(memberUsers);
                    setAssigneeError(null);
                    return;
                }
                try {
                    const allUsers = await getUsers();
                    if (cancelled) return;
                    setAssigneeOptions(filterAssignableUsers(allUsers));
                    setAssigneeError(
                        err.message
                            ? `Using workspace users (${err.message})`
                            : null
                    );
                } catch (fallbackErr) {
                    if (cancelled) return;
                    setAssigneeOptions([]);
                    setAssigneeError(
                        fallbackErr.message ||
                            err.message ||
                            "Could not load assignees. Check that Django is running."
                    );
                }
            } finally {
                if (!cancelled) setAssigneeLoading(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [showCreateTask, projectId, teamMembers]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        const numericProjectId = Number(projectId);
        if (!numericProjectId || Number.isNaN(numericProjectId)) {
            toast.error("Invalid project. Open a project from the API-backed list.");
            return;
        }

        setIsSubmitting(true);

        try {
            const payload = {
                title: formData.title.trim(),
                description: formData.description,
                type: formData.type,
                status: formData.status,
                priority: formData.priority,
                projectId: numericProjectId,
                due_date: formData.due_date || null,
            };

            if (formData.assigneeId) {
                payload.assigneeId = Number(formData.assigneeId);
            } else if (authUser?.role === "DEVELOPER" && authUser?.id) {
                payload.assigneeId = Number(authUser.id);
            }

            const created = await createTask(payload);
            dispatch(addTask(normalizeTask(created)));

            toast.success("Task created successfully");
            setShowCreateTask(false);
            setFormData({
                title: "",
                description: "",
                type: "TASK",
                status: "TODO",
                priority: "MEDIUM",
                assigneeId: "",
                due_date: "",
            });
        } catch (error) {
            toast.error(error?.response?.data?.message || error.message || "Failed to create task");
        } finally {
            setIsSubmitting(false);
        }
    };

    return showCreateTask ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 dark:bg-black/60 backdrop-blur">
            <div className="bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg shadow-lg w-full max-w-md p-6 text-zinc-900 dark:text-white">
                <h2 className="text-xl font-bold mb-4">Create New Task</h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1">
                        <label htmlFor="title" className="text-sm font-medium">
                            Title
                        </label>
                        <input
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            placeholder="Task title"
                            className="w-full rounded dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-zinc-900 dark:text-zinc-200 text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                    </div>

                    <div className="space-y-1">
                        <label htmlFor="description" className="text-sm font-medium">
                            Description
                        </label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Describe the task"
                            className="w-full rounded dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-zinc-900 dark:text-zinc-200 text-sm mt-1 h-24 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Type</label>
                            <select
                                value={formData.type}
                                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                className="w-full rounded dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-zinc-900 dark:text-zinc-200 text-sm mt-1"
                            >
                                <option value="BUG">Bug</option>
                                <option value="FEATURE">Feature</option>
                                <option value="TASK">Task</option>
                                <option value="IMPROVEMENT">Improvement</option>
                                <option value="OTHER">Other</option>
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="text-sm font-medium">Priority</label>
                            <select
                                value={formData.priority}
                                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                                className="w-full rounded dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-zinc-900 dark:text-zinc-200 text-sm mt-1"
                            >
                                <option value="LOW">Low</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="HIGH">High</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Assignee</label>
                            <select
                                value={formData.assigneeId}
                                onChange={(e) =>
                                    setFormData({ ...formData, assigneeId: e.target.value })
                                }
                                disabled={assigneeLoading || assigneeOptions.length === 0}
                                className="w-full rounded dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-zinc-900 dark:text-zinc-200 text-sm mt-1 disabled:opacity-60"
                            >
                                <option value="">
                                    {assigneeLoading
                                        ? "Loading assignees..."
                                        : assigneeOptions.length === 0
                                          ? "No assignees available"
                                          : "Unassigned"}
                                </option>
                                {assigneeOptions.map((user) => (
                                    <option key={user.id} value={String(user.id)}>
                                        {assigneeLabel(user)}
                                    </option>
                                ))}
                            </select>
                            {assigneeLoading && (
                                <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1">
                                    <Loader2 className="size-3 animate-spin" />
                                    Loading team members...
                                </p>
                            )}
                            {assigneeError && !assigneeLoading && (
                                <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                                    {assigneeError}
                                </p>
                            )}
                        </div>

                        <div className="space-y-1">
                            <label className="text-sm font-medium">Status</label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                className="w-full rounded dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-zinc-900 dark:text-zinc-200 text-sm mt-1"
                            >
                                <option value="TODO">To Do</option>
                                <option value="IN_PROGRESS">In Progress</option>
                                <option value="DONE">Done</option>
                            </select>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm font-medium">Due Date</label>
                        <div className="flex items-center gap-2">
                            <CalendarIcon className="size-5 text-zinc-500 dark:text-zinc-400" />
                            <input
                                type="date"
                                value={formData.due_date}
                                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                                className="w-full rounded dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-zinc-900 dark:text-zinc-200 text-sm mt-1"
                            />
                        </div>
                        {formData.due_date && (
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                {format(new Date(formData.due_date), "PPP")}
                            </p>
                        )}
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setShowCreateTask(false)}
                            className="rounded border border-zinc-300 dark:border-zinc-700 px-5 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="rounded px-5 py-2 text-sm bg-gradient-to-br from-blue-500 to-blue-600 hover:opacity-90 text-white dark:text-zinc-200 transition disabled:opacity-50"
                        >
                            {isSubmitting ? "Creating..." : "Create Task"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    ) : null;
}
