import { useEffect, useState } from "react";
import { Plus, Save } from "lucide-react";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import { updateProject } from "../api/client";
import { mapProjectStatusToApi, normalizeProject } from "../api/normalize";
import { updateProject as updateProjectInStore } from "../features/workspaceSlice";
import AddProjectMember from "./AddProjectMember";

function toDateInput(value) {
    if (!value) return "";
    if (typeof value === "string") return value.slice(0, 10);
    try {
        return value.toISOString().slice(0, 10);
    } catch {
        return "";
    }
}

export default function ProjectSettings({ project }) {
    const dispatch = useDispatch();

    const [formData, setFormData] = useState({
        name: "",
        description: "",
        status: "ACTIVE",
        priority: "MEDIUM",
        start_date: "",
        end_date: "",
        progress: 0,
    });

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!project?.id) return;

        setIsSubmitting(true);
        try {
            const updated = await updateProject(project.id, {
                name: formData.name,
                description: formData.description,
                status: mapProjectStatusToApi(formData.status),
                priority: formData.priority,
                progress: formData.progress,
                start_date: formData.start_date || null,
                end_date: formData.end_date || null,
            });
            dispatch(updateProjectInStore(normalizeProject(updated)));
            toast.success("Project saved");
        } catch (err) {
            toast.error(err.message || "Failed to save project");
        } finally {
            setIsSubmitting(false);
        }
    };

    useEffect(() => {
        if (project) {
            setFormData({
                name: project.name || "",
                description: project.description || "",
                status: project.status || "ACTIVE",
                priority: project.priority || "MEDIUM",
                start_date: toDateInput(project.start_date),
                end_date: toDateInput(project.end_date),
                progress: project.progress || 0,
            });
        }
    }, [project]);

    const inputClasses =
        "w-full px-3 py-2 rounded mt-2 border text-sm dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-300";
    const cardClasses =
        "rounded-lg border p-6 not-dark:bg-white dark:bg-gradient-to-br dark:from-zinc-800/70 dark:to-zinc-900/50 border-zinc-300 dark:border-zinc-800";
    const labelClasses = "text-sm text-zinc-600 dark:text-zinc-400";

    const members = project?.members || [];

    return (
        <div className="grid lg:grid-cols-2 gap-8">
            <div className={cardClasses}>
                <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-300 mb-4">
                    Project Details
                </h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <label className={labelClasses}>Project Name</label>
                        <input
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className={inputClasses}
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <label className={labelClasses}>Description</label>
                        <textarea
                            value={formData.description}
                            onChange={(e) =>
                                setFormData({ ...formData, description: e.target.value })
                            }
                            className={inputClasses + " h-24"}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className={labelClasses}>Status</label>
                            <select
                                value={formData.status}
                                onChange={(e) =>
                                    setFormData({ ...formData, status: e.target.value })
                                }
                                className={inputClasses}
                            >
                                <option value="ACTIVE">Active</option>
                                <option value="COMPLETED">Completed</option>
                                <option value="ON_HOLD">On Hold</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className={labelClasses}>Priority</label>
                            <select
                                value={formData.priority}
                                onChange={(e) =>
                                    setFormData({ ...formData, priority: e.target.value })
                                }
                                className={inputClasses}
                            >
                                <option value="LOW">Low</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="HIGH">High</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className={labelClasses}>Start Date</label>
                            <input
                                type="date"
                                value={formData.start_date}
                                onChange={(e) =>
                                    setFormData({ ...formData, start_date: e.target.value })
                                }
                                className={inputClasses}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className={labelClasses}>End Date</label>
                            <input
                                type="date"
                                value={formData.end_date}
                                onChange={(e) =>
                                    setFormData({ ...formData, end_date: e.target.value })
                                }
                                className={inputClasses}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className={labelClasses}>Progress: {formData.progress}%</label>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            step="5"
                            value={formData.progress}
                            onChange={(e) =>
                                setFormData({ ...formData, progress: Number(e.target.value) })
                            }
                            className="w-full accent-blue-500"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="ml-auto flex items-center text-sm gap-2 bg-gradient-to-br from-blue-500 to-blue-600 text-white px-4 py-2 rounded"
                    >
                        <Save className="size-4" />
                        {isSubmitting ? "Saving..." : "Save Changes"}
                    </button>
                </form>
            </div>

            <div className="space-y-6">
                <div className={cardClasses}>
                    <div className="flex items-center justify-between gap-4">
                        <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-300">
                            Team Members ({members.length})
                        </h2>
                        <button
                            type="button"
                            onClick={() => setIsDialogOpen(true)}
                            className="p-2 rounded-lg border border-zinc-300 dark:border-zinc-700"
                        >
                            <Plus className="size-4" />
                        </button>
                        <AddProjectMember
                            isDialogOpen={isDialogOpen}
                            setIsDialogOpen={setIsDialogOpen}
                        />
                    </div>

                    {members.length > 0 ? (
                        <div className="space-y-2 mt-2 max-h-48 overflow-y-auto">
                            {members.map((member) => (
                                <div
                                    key={member.id || member.userId}
                                    className="flex items-center justify-between px-3 py-2 rounded dark:bg-zinc-800 text-sm"
                                >
                                    <span>{member?.user?.name || member?.user?.email}</span>
                                    {String(project.team_lead) === String(member.userId) && (
                                        <span className="text-xs text-blue-500">Lead</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-zinc-500 mt-2">No members yet. Add one above.</p>
                    )}
                </div>
            </div>
        </div>
    );
}
