from django.utils import timezone


def _task_counts(tasks):
    today = timezone.localdate()
    done = todo = in_progress = overdue = 0
    for task in tasks:
        if task.status == "DONE":
            done += 1
        elif task.status == "IN_PROGRESS":
            in_progress += 1
        else:
            todo += 1
        if task.due_date and task.due_date < today and task.status != "DONE":
            overdue += 1
    return done, in_progress, todo, overdue


def generate_project_reply(project, tasks, user_message: str) -> str:
    """Context-aware assistant using live project and task data."""
    msg = (user_message or "").strip().lower()
    title = project.title
    done, in_progress, todo, overdue = _task_counts(tasks)
    total = len(tasks)
    member_count = project.members.count()

    if not msg or msg in ("hi", "hello", "hey", "help", "?"):
        return (
            f"Hello! I'm the assistant for **{title}**. "
            f"You can ask about status, progress, tasks, overdue work, priorities, or team size."
        )

    if any(k in msg for k in ("status", "how is", "how's")):
        return (
            f"**{title}** is **{project.status.replace('_', ' ')}** "
            f"with **{project.priority}** priority and **{project.progress}%** progress."
        )

    if any(k in msg for k in ("progress", "complete", "completion")):
        return (
            f"**{title}** is **{project.progress}%** complete. "
            f"Tasks: {done} done, {in_progress} in progress, {todo} to do (of {total} total)."
        )

    if any(k in msg for k in ("task", "tasks", "todo", "backlog")):
        if total == 0:
            return f"There are no tasks on **{title}** yet. Create one from the Tasks tab."
        lines = [f"**{title}** has **{total}** tasks: {done} done, {in_progress} in progress, {todo} to do."]
        if overdue:
            lines.append(f"**{overdue}** task(s) are overdue.")
        open_tasks = [t for t in tasks if t.status != "DONE"][:5]
        if open_tasks and ("list" in msg or "show" in msg or "what" in msg):
            lines.append("Open tasks:")
            for t in open_tasks:
                names = [u.name for u in t.assignees.all()]
                assignee_label = ", ".join(names) if names else "Unassigned"
                lines.append(f"• {t.title} ({t.status}, {assignee_label})")
        return " ".join(lines)

    if any(k in msg for k in ("overdue", "late", "behind")):
        if overdue == 0:
            return f"No overdue tasks on **{title}**. Nice work!"
        overdue_tasks = [
            t for t in tasks
            if t.due_date and t.due_date < timezone.localdate() and t.status != "DONE"
        ]
        names = ", ".join(t.title for t in overdue_tasks[:5])
        extra = f" (+{len(overdue_tasks) - 5} more)" if len(overdue_tasks) > 5 else ""
        return f"**{overdue}** overdue task(s) on **{title}**: {names}{extra}."

    if any(k in msg for k in ("team", "member", "people", "assign")):
        return (
            f"**{title}** has **{member_count}** team member(s) on the project. "
            f"Add members from Settings or when creating the project."
        )

    if any(k in msg for k in ("priority", "urgent", "important")):
        high = sum(1 for t in tasks if t.priority == "HIGH" and t.status != "DONE")
        return (
            f"Project priority is **{project.priority}**. "
            f"There are **{high}** open high-priority task(s)."
        )

    if any(k in msg for k in ("date", "deadline", "timeline", "when")):
        start = project.start_date.isoformat() if project.start_date else "not set"
        end = project.end_date.isoformat() if project.end_date else "not set"
        return f"**{title}** timeline: start **{start}**, end **{end}**."

    if any(k in msg for k in ("summary", "overview", "report")):
        return (
            f"**{title}** — {project.status}, {project.progress}% progress, "
            f"{total} tasks ({done} done, {overdue} overdue), {member_count} members."
        )

    return (
        f"I'm focused on **{title}**. Try asking about tasks, status, progress, overdue items, "
        f"team, or say **summary** for a quick overview."
    )
