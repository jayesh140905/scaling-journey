/** Map UI status values to Django API allowed values */
export function mapProjectStatusToApi(status) {
    const map = {
        PLANNING: "ACTIVE",
        CANCELLED: "ON_HOLD",
        ACTIVE: "ACTIVE",
        COMPLETED: "COMPLETED",
        ON_HOLD: "ON_HOLD",
    };
    return map[status] || "ACTIVE";
}

export function normalizeProject(project) {
    if (!project) return project;
    return {
        ...project,
        id: project.id,
        name: project.name || project.title,
        tasks: project.tasks || [],
        members: project.members || [],
    };
}

export function normalizeTask(task) {
    if (!task) return task;
    return {
        ...task,
        id: task.id,
        projectId: task.projectId ?? task.project_id,
        assigneeId: task.assigneeId ?? task.assignee_id,
        comments: task.comments || [],
    };
}
