import { format } from "date-fns";
import * as XLSX from "xlsx";
import { taskAssigneeNames } from "./taskAssignees";

function sanitizeFilename(name) {
    return (name || "project")
        .replace(/[^\w\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-")
        .slice(0, 80) || "project";
}

function formatStatus(status) {
    return (status || "").replace(/_/g, " ");
}

function computeTaskStats(tasks) {
    const now = new Date();
    let completed = 0;
    let inProgress = 0;
    let overdue = 0;

    for (const task of tasks) {
        if (task.status === "DONE") completed++;
        if (task.status === "IN_PROGRESS") inProgress++;
        if (task.due_date && new Date(task.due_date) < now && task.status !== "DONE") {
            overdue++;
        }
    }

    return { completed, inProgress, overdue };
}

function teamMemberLabels(project) {
    const members = project?.members || [];
    return members
        .map((m) => {
            const u = m.user || m;
            if (!u) return null;
            const name = u.name || u.email || "Unknown";
            const role = u.roleLabel || u.role;
            return role ? `${name} (${role})` : name;
        })
        .filter(Boolean);
}

/**
 * Build and download a concise project summary workbook (.xlsx).
 */
export function downloadProjectReport(project, tasks = []) {
    if (!project) return;

    const { completed, inProgress, overdue } = computeTaskStats(tasks);
    const team = teamMemberLabels(project);
    const generatedAt = format(new Date(), "PPpp");

    const summaryRows = [
        ["Project Summary Report"],
        ["Generated", generatedAt],
        [],
        ["Field", "Value"],
        ["Project Name", project.name || project.title || ""],
        ["Status", formatStatus(project.status)],
        ["Total Tasks", tasks.length],
        ["Completed Tasks", completed],
        ["In Progress Tasks", inProgress],
        ["Overdue Tasks", overdue],
        ["Team Members", team.length ? team.join("; ") : "—"],
    ];

    const taskHeader = ["Title", "Assignees", "Status", "Priority", "Due Date"];
    const taskRows = tasks.map((task) => [
        task.title || "",
        taskAssigneeNames(task).join(", ") || "Unassigned",
        formatStatus(task.status),
        task.priority || "",
        task.due_date ? format(new Date(task.due_date), "yyyy-MM-dd") : "",
    ]);

    const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
    summarySheet["!cols"] = [{ wch: 22 }, { wch: 48 }];

    const tasksSheetData = [["Task Summary"], [], taskHeader, ...taskRows];
    const tasksSheet = XLSX.utils.aoa_to_sheet(tasksSheetData);
    tasksSheet["!cols"] = [
        { wch: 36 },
        { wch: 28 },
        { wch: 14 },
        { wch: 10 },
        { wch: 12 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, summarySheet, "Summary");
    XLSX.utils.book_append_sheet(workbook, tasksSheet, "Tasks");

    const filename = `${sanitizeFilename(project.name || project.title)}-report.xlsx`;
    XLSX.writeFile(workbook, filename);
}
