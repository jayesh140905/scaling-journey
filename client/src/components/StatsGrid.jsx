import { FolderOpen, CheckCircle, AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { getDashboardStats } from "../api/client";

export default function StatsGrid() {
    const currentWorkspace = useSelector(
        (state) => state?.workspace?.currentWorkspace || null
    );
    const user = useSelector((state) => state.auth?.user);

    const [stats, setStats] = useState({
        totalProjects: 0,
        activeProjects: 0,
        completedProjects: 0,
        overdueIssues: 0,
    });

    useEffect(() => {
        const projects = currentWorkspace?.projects || [];

        const computeLocal = () => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            setStats({
                totalProjects: projects.length,
                activeProjects: projects.filter(
                    (p) => p.status !== "COMPLETED" && p.status !== "ON_HOLD"
                ).length,
                completedProjects: projects.filter((p) => p.status === "COMPLETED").length,
                overdueIssues: projects.reduce((acc, project) => {
                    const tasks = project.tasks || [];
                    return (
                        acc +
                        tasks.filter((t) => {
                            if (!t.due_date || t.status === "DONE") return false;
                            const due = new Date(t.due_date);
                            due.setHours(0, 0, 0, 0);
                            return due < today;
                        }).length
                    );
                }, 0),
            });
        };

        computeLocal();

        getDashboardStats(user?.id)
            .then((data) => {
                if (!data) return;
                setStats({
                    totalProjects: data.total_projects ?? projects.length,
                    activeProjects: data.active_projects ?? 0,
                    completedProjects: data.completed_projects ?? 0,
                    overdueIssues: data.overdue_tasks ?? 0,
                });
            })
            .catch(() => {
                /* keep local fallback */
            });
    }, [currentWorkspace, user?.id]);

    const statCards = [
        {
            icon: FolderOpen,
            title: "Total Projects",
            value: stats.totalProjects,
            subtitle: `projects in ${currentWorkspace?.name || "workspace"}`,
            bgColor: "bg-blue-500/10",
            textColor: "text-blue-500",
            to: "/projects",
        },
        {
            icon: CheckCircle,
            title: "Completed Projects",
            value: stats.completedProjects,
            subtitle: `of ${stats.totalProjects} total`,
            bgColor: "bg-emerald-500/10",
            textColor: "text-emerald-500",
        },
        {
            icon: AlertTriangle,
            title: "Overdue",
            value: stats.overdueIssues,
            subtitle: "tasks need attention",
            bgColor: "bg-amber-500/10",
            textColor: "text-amber-500",
        },
    ];

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 my-9">
            {statCards.map(
                ({ icon: Icon, title, value, subtitle, bgColor, textColor, to }, i) => {
                    const cardClass =
                        "block bg-white dark:bg-zinc-950 dark:bg-gradient-to-br dark:from-zinc-800/70 dark:to-zinc-900/50 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition duration-200 rounded-md" +
                        (to ? " cursor-pointer hover:shadow-sm" : "");

                    const content = (
                        <div className="p-6 py-4">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-1">
                                        {title}
                                    </p>
                                    <p className="text-3xl font-bold text-zinc-800 dark:text-white">
                                        {value}
                                    </p>
                                    {subtitle && (
                                        <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
                                            {subtitle}
                                        </p>
                                    )}
                                </div>
                                <div className={`p-3 rounded-xl ${bgColor} bg-opacity-20`}>
                                    <Icon size={20} className={textColor} />
                                </div>
                            </div>
                        </div>
                    );

                    return to ? (
                        <Link key={i} to={to} className={cardClass}>
                            {content}
                        </Link>
                    ) : (
                        <div key={i} className={cardClass}>
                            {content}
                        </div>
                    );
                }
            )}
        </div>
    );
}
