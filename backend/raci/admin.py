from django.contrib import admin

from raci.models import RACIAssignment, RACIRow


class RACIAssignmentInline(admin.TabularInline):
    model = RACIAssignment
    extra = 0


@admin.register(RACIRow)
class RACIRowAdmin(admin.ModelAdmin):
    list_display = ("title", "project", "task", "sort_order")
    list_filter = ("project",)
    inlines = [RACIAssignmentInline]


@admin.register(RACIAssignment)
class RACIAssignmentAdmin(admin.ModelAdmin):
    list_display = ("row", "user", "role", "updated_at")
    list_filter = ("role",)
