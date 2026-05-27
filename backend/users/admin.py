from django.contrib import admin

from users.models import User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "role", "avatar_initials", "created_at")
    search_fields = ("name", "email")
    list_filter = ("role",)
