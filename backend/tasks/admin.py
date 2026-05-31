from django.contrib import admin

from tasks.models import Subtask, Task


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ("title", "project", "status", "priority", "type", "due_date")
    list_filter = ("status", "priority", "type")
    search_fields = ("title", "description")
    filter_horizontal = ("assignees",)


@admin.register(Subtask)
class SubtaskAdmin(admin.ModelAdmin):
    list_display = ("title", "task", "status", "assignee")
    list_filter = ("status",)
