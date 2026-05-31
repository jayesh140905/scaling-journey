from django.db import migrations, models


def copy_assignee_to_assignees(apps, schema_editor):
    Task = apps.get_model("tasks", "Task")
    for task in Task.objects.exclude(assignee_id=None).iterator():
        task.assignees.add(task.assignee_id)


def noop(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ("tasks", "0002_subtask"),
        ("users", "0003_alter_user_role"),
    ]

    operations = [
        migrations.AddField(
            model_name="task",
            name="assignees",
            field=models.ManyToManyField(
                blank=True,
                related_name="assigned_tasks",
                to="users.user",
            ),
        ),
        migrations.RunPython(copy_assignee_to_assignees, noop),
        migrations.RemoveField(
            model_name="task",
            name="assignee",
        ),
    ]
