from django.contrib import admin

from chatbot.models import ProjectChatMessage


@admin.register(ProjectChatMessage)
class ProjectChatMessageAdmin(admin.ModelAdmin):
    list_display = ("project", "role", "content", "created_at")
    list_filter = ("role", "project")
