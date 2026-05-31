import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { CheckCircle, Clock, AlertTriangle, Users, ArrowRightIcon } from "lucide-react";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];
const PRIORITY_COLORS = {
    LOW: "text-red-600 bg-red-200 dark:text-red-500 dark:bg-red-600",
    MEDIUM: "text-blue-600 bg-blue-200 dark:text-blue-500 dark:bg-blue-600",
    HIGH: "text-emerald-600 bg-emerald-200 dark:text-emerald-500 dark:bg-emerald-600",
};

const CLICKABLE_CARD =
    "cursor-pointer transition-shadow hover:ring-2 hover:ring-blue-500/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50";
const CLICKABLE_CHART = "cursor-pointer";

function ChartHint() {
    return (
        <p className="text-xs text-zinc-500 dark:text-zinc-500 mb-3">
            Click a segment, bar, or metric to view matching tasks
        </p>
    );
}

const ProjectAnalytics = ({ project, tasks, onDrillDown }) => {
    const { stats, statusData, typeData, priorityData } = useMemo(() => {
        const now = new Date();
        const total = tasks.length;

        const stats = {
            total,
            completed: 0,
            inProgress: 0,
            todo: 0,
            overdue: 0,
        };

        const statusMap = { TODO: 0, IN_PROGRESS: 0, DONE: 0 };
        const typeMap = { TASK: 0, BUG: 0, FEATURE: 0, IMPROVEMENT: 0, OTHER: 0 };
        const priorityMap = { LOW: 0, MEDIUM: 0, HIGH: 0 };

        tasks.forEach((t) => {
            if (t.status === "DONE") stats.completed++;
            if (t.status === "IN_PROGRESS") stats.inProgress++;
            if (t.status === "TODO") stats.todo++;
            if (new Date(t.due_date) < now && t.status !== "DONE") stats.overdue++;

            if (statusMap[t.status] !== undefined) statusMap[t.status]++;
            if (typeMap[t.type] !== undefined) typeMap[t.type]++;
            if (priorityMap[t.priority] !== undefined) priorityMap[t.priority]++;
        });

        return {
            stats,
            statusData: Object.entries(statusMap).map(([statusKey, value]) => ({
                name: statusKey.replace(/_/g, " "),
                statusKey,
                value,
            })),
            typeData: Object.entries(typeMap)
                .filter(([, v]) => v > 0)
                .map(([typeKey, value]) => ({ name: typeKey, typeKey, value })),
            priorityData: Object.entries(priorityMap).map(([priorityKey, value]) => ({
                name: priorityKey,
                priorityKey,
                value,
                percentage: total > 0 ? Math.round((value / total) * 100) : 0,
            })),
        };
    }, [tasks]);

    const completionRate = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;

    const drill = (filterPatch) => {
        if (onDrillDown) onDrillDown(filterPatch);
    };

    const handleStatusBarClick = (entry, index) => {
        const key =
            entry?.payload?.statusKey ??
            entry?.statusKey ??
            statusData[index]?.statusKey;
        if (key) drill({ status: key });
    };

    const handleTypePieClick = (entry) => {
        const key = entry?.payload?.typeKey ?? entry?.typeKey ?? entry?.name;
        if (key) drill({ type: key });
    };

    const handlePriorityClick = (priorityKey) => {
        drill({ priority: priorityKey });
    };

    const metrics = [
        {
            label: "Completion Rate",
            value: `${completionRate}%`,
            color: "text-emerald-600 dark:text-emerald-400",
            icon: <CheckCircle className="size-5 text-emerald-600 dark:text-emerald-400" />,
            bg: "bg-emerald-200 dark:bg-emerald-500/10",
            clickable: true,
            title: "View completed tasks",
            onClick: () => drill({ status: "DONE" }),
        },
        {
            label: "Active Tasks",
            value: stats.inProgress,
            color: "text-blue-600 dark:text-blue-400",
            icon: <Clock className="size-5 text-blue-600 dark:text-blue-400" />,
            bg: "bg-blue-200 dark:bg-blue-500/10",
            clickable: true,
            title: "View in-progress tasks",
            onClick: () => drill({ active: true }),
        },
        {
            label: "Overdue Tasks",
            value: stats.overdue,
            color: "text-red-600 dark:text-red-400",
            icon: <AlertTriangle className="size-5 text-red-600 dark:text-red-400" />,
            bg: "bg-red-200 dark:bg-red-500/10",
            clickable: true,
            title: "View overdue tasks",
            onClick: () => drill({ overdue: true }),
        },
        {
            label: "Team Size",
            value: project?.members?.length || 0,
            color: "text-purple-600 dark:text-purple-400",
            icon: <Users className="size-5 text-purple-600 dark:text-purple-400" />,
            bg: "bg-purple-200 dark:bg-purple-500/10",
            clickable: false,
            title: "Team member count (not a task filter)",
        },
    ];

    return (
        <div className="space-y-6">
            <ChartHint />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {metrics.map((m, i) => (
                    <div
                        key={i}
                        role={m.clickable ? "button" : undefined}
                        tabIndex={m.clickable ? 0 : undefined}
                        title={m.title}
                        onClick={m.clickable ? m.onClick : undefined}
                        onKeyDown={
                            m.clickable
                                ? (e) => {
                                      if (e.key === "Enter" || e.key === " ") {
                                          e.preventDefault();
                                          m.onClick();
                                      }
                                  }
                                : undefined
                        }
                        className={`not-dark:bg-white dark:bg-gradient-to-br dark:from-zinc-800/70 dark:to-zinc-900/50 border border-zinc-300 dark:border-zinc-800 rounded-lg p-6 ${
                            m.clickable ? CLICKABLE_CARD : ""
                        }`}
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-zinc-600 dark:text-zinc-400 text-sm">{m.label}</p>
                                <p className={`text-xl font-bold ${m.color}`}>{m.value}</p>
                            </div>
                            <div className={`p-2 rounded-md ${m.bg}`}>{m.icon}</div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
                <div className="not-dark:bg-white dark:bg-gradient-to-br dark:from-zinc-800/70 dark:to-zinc-900/50 border border-zinc-300 dark:border-zinc-800 rounded-lg p-6">
                    <h2 className="text-zinc-900 dark:text-white mb-1 font-medium">Tasks by Status</h2>
                    <p className="text-xs text-zinc-500 mb-4">Click a bar or label</p>
                    <ResponsiveContainer width="100%" height={300} className={CLICKABLE_CHART}>
                        <BarChart data={statusData}>
                            <XAxis
                                dataKey="name"
                                tick={({ x, y, payload }) => {
                                    const item = statusData.find((d) => d.name === payload.value);
                                    return (
                                        <text
                                            x={x}
                                            y={y}
                                            dy={16}
                                            textAnchor="middle"
                                            fill="#52525b"
                                            fontSize={12}
                                            className="cursor-pointer hover:fill-blue-500"
                                            onClick={() => item && drill({ status: item.statusKey })}
                                        >
                                            {payload.value}
                                        </text>
                                    );
                                }}
                                axisLine={{ stroke: "#d4d4d8" }}
                            />
                            <YAxis tick={{ fill: "#52525b", fontSize: 12 }} axisLine={{ stroke: "#d4d4d8" }} />
                            <Tooltip
                                cursor={{ fill: "rgba(59, 130, 246, 0.08)" }}
                                contentStyle={{ fontSize: 12 }}
                            />
                            <Bar
                                dataKey="value"
                                fill="#3b82f6"
                                radius={[4, 4, 0, 0]}
                                className="cursor-pointer"
                                onClick={handleStatusBarClick}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                <div className="not-dark:bg-white dark:bg-gradient-to-br dark:from-zinc-800/70 dark:to-zinc-900/50 border border-zinc-300 dark:border-zinc-800 rounded-lg p-6">
                    <h2 className="text-zinc-900 dark:text-white mb-1 font-medium">Tasks by Type</h2>
                    <p className="text-xs text-zinc-500 mb-4">Click a slice or label</p>
                    <ResponsiveContainer width="100%" height={300} className={CLICKABLE_CHART}>
                        <PieChart>
                            <Pie
                                data={typeData}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                outerRadius={100}
                                className="cursor-pointer outline-none"
                                label={({ name, value }) => `${name}: ${value}`}
                                onClick={handleTypePieClick}
                            >
                                {typeData.map((_, i) => (
                                    <Cell
                                        key={i}
                                        fill={COLORS[i % COLORS.length]}
                                        className="cursor-pointer hover:opacity-80"
                                    />
                                ))}
                            </Pie>
                            <Tooltip contentStyle={{ fontSize: 12 }} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="not-dark:bg-white dark:bg-gradient-to-br dark:from-zinc-800/70 dark:to-zinc-900/50 border border-zinc-300 dark:border-zinc-800 rounded-lg p-6">
                <h2 className="text-zinc-900 dark:text-white mb-1 font-medium">Tasks by Priority</h2>
                <p className="text-xs text-zinc-500 mb-4">Click a priority row</p>
                <div className="space-y-4">
                    {priorityData.map((p) => (
                        <div
                            key={p.name}
                            role="button"
                            tabIndex={0}
                            title={`View ${p.name.toLowerCase()} priority tasks`}
                            onClick={() => handlePriorityClick(p.priorityKey)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    handlePriorityClick(p.priorityKey);
                                }
                            }}
                            className={`space-y-2 rounded-lg p-2 -mx-2 ${CLICKABLE_CARD}`}
                        >
                            <div className="flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                    <ArrowRightIcon
                                        className={`size-3.5 ${PRIORITY_COLORS[p.name]} bg-transparent dark:bg-transparent`}
                                    />
                                    <span className="text-zinc-900 dark:text-zinc-200 capitalize">
                                        {p.name.toLowerCase()}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-zinc-600 dark:text-zinc-400 text-sm">
                                        {p.value} tasks
                                    </span>
                                    <span className="px-2 py-0.5 border border-zinc-400 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 text-xs rounded">
                                        {p.percentage}%
                                    </span>
                                </div>
                            </div>
                            <div className="w-full bg-zinc-300 dark:bg-zinc-800 rounded-full h-1.5 pointer-events-none">
                                <div
                                    className={`h-1.5 rounded-full ${PRIORITY_COLORS[p.name]}`}
                                    style={{ width: `${p.percentage}%` }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default ProjectAnalytics;
