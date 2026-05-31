import { format } from "date-fns";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarIcon, Loader2, MessageCircle, PenIcon } from "lucide-react";
import { assets } from "../assets/assets";
import { getProjectAssignees, getUsers, updateTask as updateTaskApi } from "../api/client";
import { normalizeTask } from "../api/normalize";
import { updateTask } from "../features/workspaceSlice";
import AssigneeAvatars from "../components/AssigneeAvatars";
import AssigneeMultiSelect from "../components/AssigneeMultiSelect";
import { isReadOnly } from "../utils/permissions";
import {
    filterAssignableUsers,
    membersToUsers,
    mergeAssigneeLists,
} from "../utils/assignees";
import { getTaskAssigneeIds } from "../utils/taskAssignees";

const TaskDetails = () => {
    const dispatch = useDispatch();
    const [searchParams] = useSearchParams();
    const projectId = searchParams.get("projectId");
    const taskId = searchParams.get("taskId");

    const user = useSelector((state) => state.auth.user);
    const readOnly = isReadOnly(user);
    const { currentWorkspace } = useSelector((state) => state.workspace);

    const [task, setTask] = useState(null);
    const [project, setProject] = useState(null);
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState("");
    const [loading, setLoading] = useState(true);

    const [assigneeOptions, setAssigneeOptions] = useState([]);
    const [assigneeLoading, setAssigneeLoading] = useState(false);
    const [assigneeIds, setAssigneeIds] = useState([]);
    const [savingAssignees, setSavingAssignees] = useState(false);

    const fetchTaskDetails = useCallback(() => {
        setLoading(true);
        if (!projectId || !taskId || !currentWorkspace?.projects) {
            setLoading(false);
            return;
        }

        const proj = currentWorkspace.projects.find((p) => String(p.id) === String(projectId));
        if (!proj) {
            setLoading(false);
            return;
        }

        const tsk = proj.tasks?.find((t) => String(t.id) === String(taskId));
        if (!tsk) {
            setLoading(false);
            return;
        }

        const normalized = normalizeTask(tsk);
        setTask(normalized);
        setProject(proj);
        setAssigneeIds(getTaskAssigneeIds(normalized));
        setLoading(false);
    }, [projectId, taskId, currentWorkspace]);

    useEffect(() => {
        fetchTaskDetails();
    }, [fetchTaskDetails]);

    useEffect(() => {
        if (!projectId || !project) return;

        const numericId = Number(projectId);
        if (!numericId || Number.isNaN(numericId)) return;

        let cancelled = false;
        setAssigneeLoading(true);

        const load = async () => {
            try {
                const fromApi = await getProjectAssignees(numericId);
                if (cancelled) return;
                setAssigneeOptions(
                    mergeAssigneeLists(fromApi, membersToUsers(project.members || []))
                );
            } catch {
                if (cancelled) return;
                setAssigneeOptions(filterAssignableUsers(membersToUsers(project.members || [])));
                try {
                    const allUsers = await getUsers();
                    if (!cancelled) setAssigneeOptions(filterAssignableUsers(allUsers));
                } catch {
                    if (!cancelled) setAssigneeOptions([]);
                }
            } finally {
                if (!cancelled) setAssigneeLoading(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [projectId, project]);

    const handleAssigneesChange = async (nextIds) => {
        if (!task || readOnly) return;
        setAssigneeIds(nextIds);
        setSavingAssignees(true);
        try {
            const updated = await updateTaskApi(task.id, { assigneeIds: nextIds });
            const normalized = normalizeTask(updated);
            setTask(normalized);
            dispatch(updateTask(normalized));
            toast.success("Assignees updated");
        } catch (error) {
            setAssigneeIds(getTaskAssigneeIds(task));
            toast.error(error?.message || "Failed to update assignees");
        } finally {
            setSavingAssignees(false);
        }
    };

    const handleAddComment = async () => {
        if (!newComment.trim()) return;

        try {
            toast.loading("Adding comment...");
            await new Promise((resolve) => setTimeout(resolve, 2000));

            const dummyComment = {
                id: Date.now(),
                user: { id: 1, name: "User", image: assets.profile_img_a },
                content: newComment,
                createdAt: new Date(),
            };

            setComments((prev) => [...prev, dummyComment]);
            setNewComment("");
            toast.dismissAll();
            toast.success("Comment added.");
        } catch (error) {
            toast.dismissAll();
            toast.error(error?.response?.data?.message || error.message);
        }
    };

    if (loading) {
        return <div className="text-gray-500 dark:text-zinc-400 px-4 py-6">Loading task details...</div>;
    }
    if (!task) {
        return <div className="text-red-500 px-4 py-6">Task not found.</div>;
    }

    return (
        <div className="flex flex-col-reverse lg:flex-row gap-6 sm:p-4 text-gray-900 dark:text-zinc-100 max-w-6xl mx-auto">
            <div className="w-full lg:w-2/3">
                <div className="p-5 rounded-md border border-gray-300 dark:border-zinc-800 flex flex-col lg:h-[80vh]">
                    <h2 className="text-base font-semibold flex items-center gap-2 mb-4 text-gray-900 dark:text-white">
                        <MessageCircle className="size-5" /> Task Discussion ({comments.length})
                    </h2>

                    <div className="flex-1 md:overflow-y-scroll no-scrollbar">
                        {comments.length > 0 ? (
                            <div className="flex flex-col gap-4 mb-6 mr-2">
                                {comments.map((comment) => (
                                    <div
                                        key={comment.id}
                                        className={`sm:max-w-4/5 dark:bg-gradient-to-br dark:from-zinc-800 dark:to-zinc-900 border border-gray-300 dark:border-zinc-700 p-3 rounded-md ${comment.user.id === user?.id ? "ml-auto" : "mr-auto"}`}
                                    >
                                        <div className="flex items-center gap-2 mb-1 text-sm text-gray-500 dark:text-zinc-400">
                                            <img
                                                src={comment.user.image}
                                                alt="avatar"
                                                className="size-5 rounded-full"
                                            />
                                            <span className="font-medium text-gray-900 dark:text-white">
                                                {comment.user.name}
                                            </span>
                                            <span className="text-xs text-gray-400 dark:text-zinc-600">
                                                • {format(new Date(comment.createdAt), "dd MMM yyyy, HH:mm")}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-900 dark:text-zinc-200">{comment.content}</p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-gray-600 dark:text-zinc-500 mb-4 text-sm">
                                No comments yet. Be the first!
                            </p>
                        )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-end gap-3">
                        <textarea
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder="Write a comment..."
                            className="w-full dark:bg-zinc-800 border border-gray-300 dark:border-zinc-700 rounded-md p-2 text-sm text-gray-900 dark:text-zinc-200 resize-none focus:outline-none focus:ring-1 focus:ring-blue-600"
                            rows={3}
                        />
                        <button
                            onClick={handleAddComment}
                            className="bg-gradient-to-l from-blue-500 to-blue-600 transition-colors text-white text-sm px-5 py-2 rounded"
                        >
                            Post
                        </button>
                    </div>
                </div>
            </div>

            <div className="w-full lg:w-1/2 flex flex-col gap-6">
                <div className="p-5 rounded-md bg-white dark:bg-zinc-900 border border-gray-300 dark:border-zinc-800">
                    <div className="mb-3">
                        <h1 className="text-lg font-medium text-gray-900 dark:text-zinc-100">{task.title}</h1>
                        <div className="flex flex-wrap gap-2 mt-2">
                            <span className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-300 text-xs">
                                {task.status}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-blue-200 dark:bg-blue-900 text-blue-900 dark:text-blue-300 text-xs">
                                {task.type}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-green-200 dark:bg-emerald-900 text-green-900 dark:text-emerald-300 text-xs">
                                {task.priority}
                            </span>
                        </div>
                    </div>

                    {task.description && (
                        <p className="text-sm text-gray-600 dark:text-zinc-400 leading-relaxed mb-4">
                            {task.description}
                        </p>
                    )}

                    <hr className="border-zinc-200 dark:border-zinc-700 my-3" />

                    <div className="grid grid-cols-1 gap-4 text-sm text-gray-700 dark:text-zinc-300">
                        <div>
                            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
                                Assignees
                            </p>
                            {readOnly ? (
                                <AssigneeAvatars task={task} max={8} size="md" />
                            ) : (
                                <div className="space-y-2">
                                    <AssigneeMultiSelect
                                        users={assigneeOptions}
                                        selectedIds={assigneeIds}
                                        onChange={handleAssigneesChange}
                                        loading={assigneeLoading}
                                        busy={savingAssignees}
                                        disabled={assigneeOptions.length === 0 && !assigneeLoading}
                                        placeholder="Add assignee…"
                                        emptyLabel="Unassigned"
                                    />
                                    {savingAssignees && (
                                        <p className="text-xs text-zinc-500 flex items-center gap-1">
                                            <Loader2 className="size-3 animate-spin" />
                                            Saving…
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                        {task.due_date && (
                            <div className="flex items-center gap-2">
                                <CalendarIcon className="size-4 text-gray-500 dark:text-zinc-500" />
                                Due: {format(new Date(task.due_date), "dd MMM yyyy")}
                            </div>
                        )}
                    </div>
                </div>

                {project && (
                    <div className="p-4 rounded-md bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border border-gray-300 dark:border-zinc-800">
                        <p className="text-xl font-medium mb-4">Project Details</p>
                        <h2 className="text-gray-900 dark:text-zinc-100 flex items-center gap-2">
                            <PenIcon className="size-4" /> {project.name}
                        </h2>
                        <p className="text-xs mt-3">
                            Project Start Date: {format(new Date(project.start_date), "dd MMM yyyy")}
                        </p>
                        <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-zinc-400 mt-3">
                            <span>Status: {project.status}</span>
                            <span>Priority: {project.priority}</span>
                            <span>Progress: {project.progress}%</span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default TaskDetails;
