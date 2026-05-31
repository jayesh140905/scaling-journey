import { useState, useEffect, useMemo, useCallback } from "react";
import { useSelector } from "react-redux";
import { can, isReadOnly } from "../utils/permissions";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeftIcon, PlusIcon, SettingsIcon, BarChart3Icon, CalendarIcon, FileStackIcon, ZapIcon, Bot, Grid3x3, Download, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { downloadProjectReport } from "../utils/projectReport";
import ProjectRACI from "../components/ProjectRACI";
import ProjectChatbot from "../components/ProjectChatbot";
import ProjectAnalytics from "../components/ProjectAnalytics";
import ProjectSettings from "../components/ProjectSettings";
import CreateTaskDialog from "../components/CreateTaskDialog";
import ProjectCalendar from "../components/ProjectCalendar";
import ProjectTasks from "../components/ProjectTasks";
import { applyTaskFiltersToSearchParams } from "../utils/taskFilters";

export default function ProjectDetail() {

    const [searchParams, setSearchParams] = useSearchParams();
    const tab = searchParams.get('tab');
    const id = searchParams.get('id');

    const navigate = useNavigate();
    const authUser = useSelector((state) => state.auth.user);
    const readOnly = isReadOnly(authUser);
    const projects = useSelector((state) => state?.workspace?.currentWorkspace?.projects || []);

    const [project, setProject] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [showCreateTask, setShowCreateTask] = useState(false);
    const [activeTab, setActiveTab] = useState(tab || "tasks");
    const [downloadingReport, setDownloadingReport] = useState(false);

    const handleDownloadReport = () => {
        if (!project) return;
        setDownloadingReport(true);
        try {
            downloadProjectReport(project, tasks);
            toast.success("Report downloaded");
        } catch (err) {
            toast.error(err?.message || "Failed to generate report");
        } finally {
            setDownloadingReport(false);
        }
    };

    useEffect(() => {
        if (tab) setActiveTab(tab);
    }, [tab]);

    useEffect(() => {
        const proj = projects?.find((p) => String(p.id) === String(id));
        setProject(proj || null);
        setTasks(proj?.tasks || []);
    }, [id, projects]);

    const drillDownToTasks = useCallback(
        (filterPatch) => {
            const next = applyTaskFiltersToSearchParams(searchParams, filterPatch);
            next.set("id", id);
            next.set("tab", "tasks");
            setSearchParams(next);
            setActiveTab("tasks");
        },
        [id, searchParams, setSearchParams]
    );

    const tabItems = useMemo(
        () =>
            [
                { key: "tasks", label: "Tasks", icon: FileStackIcon, show: true },
                { key: "calendar", label: "Calendar", icon: CalendarIcon, show: true },
                { key: "analytics", label: "Analytics", icon: BarChart3Icon, show: true },
                { key: "raci", label: "RACI Matrix", icon: Grid3x3, show: true },
                { key: "assistant", label: "Assistant", icon: Bot, show: can(authUser, "canUseChatbot") },
                { key: "settings", label: "Settings", icon: SettingsIcon, show: can(authUser, "canEditProject") },
            ].filter((t) => t.show),
        [authUser]
    );

    const statusColors = {
        PLANNING: "bg-zinc-200 text-zinc-900 dark:bg-zinc-600 dark:text-zinc-200",
        ACTIVE: "bg-emerald-200 text-emerald-900 dark:bg-emerald-500 dark:text-emerald-900",
        ON_HOLD: "bg-amber-200 text-amber-900 dark:bg-amber-500 dark:text-amber-900",
        COMPLETED: "bg-blue-200 text-blue-900 dark:bg-blue-500 dark:text-blue-900",
        CANCELLED: "bg-red-200 text-red-900 dark:bg-red-500 dark:text-red-900",
    };

    if (!project) {
        return (
            <div className="p-6 text-center text-zinc-900 dark:text-zinc-200">
                <p className="text-3xl md:text-5xl mt-40 mb-10">Project not found</p>
                <button onClick={() => navigate('/projects')} className="mt-4 px-4 py-2 rounded bg-zinc-200 text-zinc-900 hover:bg-zinc-300 dark:bg-zinc-700 dark:text-white dark:hover:bg-zinc-600" >
                    Back to Projects
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-5 max-w-6xl mx-auto text-zinc-900 dark:text-white">
            {/* Header */}
            <div className="flex max-md:flex-col gap-4 flex-wrap items-start justify-between max-w-6xl">
                <div className="flex items-center gap-4">
                    <button className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-400" onClick={() => navigate('/projects')}>
                        <ArrowLeftIcon className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-3">
                        <h1 className="text-xl font-medium">{project.name}</h1>
                        <span className={`px-2 py-1 rounded text-xs capitalize ${statusColors[project.status]}`} >
                            {project.status.replace("_", " ")}
                        </span>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={handleDownloadReport}
                        disabled={downloadingReport}
                        className="flex items-center gap-2 px-4 py-2 text-sm rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50"
                    >
                        {downloadingReport ? (
                            <Loader2 className="size-4 animate-spin" />
                        ) : (
                            <Download className="size-4" />
                        )}
                        Download Report
                    </button>
                    {!readOnly && can(authUser, "canCreateTask") && (
                        <button
                            onClick={() => setShowCreateTask(true)}
                            className="flex items-center gap-2 px-5 py-2 text-sm rounded bg-gradient-to-br from-blue-500 to-blue-600 text-white"
                        >
                            <PlusIcon className="size-4" />
                            New Task
                        </button>
                    )}
                    {readOnly && (
                        <span className="text-xs text-amber-600 dark:text-amber-400 px-3 py-1 rounded border border-amber-500/30">
                            Read-only (Client)
                        </span>
                    )}
                </div>
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-2 sm:flex flex-wrap gap-6">
                {[
                    { label: "Total Tasks", value: tasks.length, color: "text-zinc-900 dark:text-white" },
                    { label: "Completed", value: tasks.filter((t) => t.status === "DONE").length, color: "text-emerald-700 dark:text-emerald-400" },
                    { label: "In Progress", value: tasks.filter((t) => t.status === "IN_PROGRESS" || t.status === "TODO").length, color: "text-amber-700 dark:text-amber-400" },
                    { label: "Team Members", value: project.members?.length || 0, color: "text-blue-700 dark:text-blue-400" },
                ].map((card, idx) => (
                    <div key={idx} className=" dark:bg-gradient-to-br dark:from-zinc-800/70 dark:to-zinc-900/50 border border-zinc-200 dark:border-zinc-800 flex justify-between sm:min-w-60 p-4 py-2.5 rounded">
                        <div>
                            <div className="text-sm text-zinc-600 dark:text-zinc-400">{card.label}</div>
                            <div className={`text-2xl font-bold ${card.color}`}>{card.value}</div>
                        </div>
                        <ZapIcon className={`size-4 ${card.color}`} />
                    </div>
                ))}
            </div>

            {/* Tabs */}
            <div>
                <div className="inline-flex flex-wrap max-sm:grid grid-cols-3 gap-2 border border-zinc-200 dark:border-zinc-800 rounded overflow-hidden">
                    {tabItems.map((tabItem) => (
                        <button key={tabItem.key} onClick={() => { setActiveTab(tabItem.key); setSearchParams({ id: id, tab: tabItem.key }) }} className={`flex items-center gap-2 px-4 py-2 text-sm transition-all ${activeTab === tabItem.key ? "bg-zinc-100 dark:bg-zinc-800/80" : "hover:bg-zinc-50 dark:hover:bg-zinc-700"}`} >
                            <tabItem.icon className="size-3.5" />
                            {tabItem.label}
                        </button>
                    ))}
                </div>

                <div className="mt-6">
                    {activeTab === "tasks" && (
                        <div className=" dark:bg-zinc-900/40 rounded max-w-6xl">
                            <ProjectTasks tasks={tasks} searchParams={searchParams} setSearchParams={setSearchParams} />
                        </div>
                    )}
                    {activeTab === "analytics" && (
                        <div className=" dark:bg-zinc-900/40 rounded max-w-6xl">
                            <ProjectAnalytics tasks={tasks} project={project} onDrillDown={drillDownToTasks} />
                        </div>
                    )}
                    {activeTab === "calendar" && (
                        <div className=" dark:bg-zinc-900/40 rounded max-w-6xl">
                            <ProjectCalendar tasks={tasks} />
                        </div>
                    )}
                    {activeTab === "settings" && (
                        <div className=" dark:bg-zinc-900/40 rounded max-w-6xl">
                            <ProjectSettings project={project} />
                        </div>
                    )}
                    {activeTab === "raci" && (
                        <div className="dark:bg-zinc-900/40 rounded max-w-6xl">
                            <ProjectRACI
                                projectId={id}
                                simplified={readOnly}
                            />
                        </div>
                    )}
                    {activeTab === "assistant" && (
                        <div className="dark:bg-zinc-900/40 rounded max-w-6xl">
                            <ProjectChatbot projectId={id} projectName={project.name} />
                        </div>
                    )}
                </div>
            </div>

            {/* Create Task Modal */}
            {showCreateTask && <CreateTaskDialog showCreateTask={showCreateTask} setShowCreateTask={setShowCreateTask} projectId={id} />}
        </div>
    );
}
