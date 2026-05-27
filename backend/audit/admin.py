from django.contrib import admin

from audit.models import ActivityLog


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ("action", "user", "entity_type", "entity_id", "created_at")
    list_filter = ("action", "entity_type")
    search_fields = ("message",)
