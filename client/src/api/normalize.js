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
    const assignees = task.assignees?.length
        ? task.assignees
        : task.assignee
          ? [task.assignee]
          : [];
    const assigneeIds =
        task.assigneeIds?.length > 0
            ? task.assigneeIds
            : task.assignee_ids?.length > 0
              ? task.assignee_ids
              : task.assigneeId != null || task.assignee_id != null
                ? [task.assigneeId ?? task.assignee_id]
                : [];
    const primary = assignees[0] ?? task.assignee ?? null;
    return {
        ...task,
        id: task.id,
        projectId: task.projectId ?? task.project_id,
        assignees,
        assigneeIds,
        assigneeId: primary?.id ?? task.assigneeId ?? task.assignee_id ?? null,
        assignee: primary,
        comments: task.comments || [],
    };
}
