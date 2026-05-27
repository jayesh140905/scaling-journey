from django.core.management.base import BaseCommand

from users.models import User, UserRole

LEGACY_MAP = {
    "ADMIN": UserRole.SUPERADMIN,
    "MANAGER": UserRole.PROJECT_LEAD,
    "MEMBER": UserRole.CLIENT,
    "DESIGNER": UserRole.DEVELOPER,
}


class Command(BaseCommand):
    help = "Map legacy role values to new RBAC roles"

    def handle(self, *args, **options):
        count = 0
        for user in User.objects.all():
            if user.role in LEGACY_MAP:
                user.role = LEGACY_MAP[user.role]
                user.save(update_fields=["role"])
                count += 1
        self.stdout.write(self.style.SUCCESS(f"Migrated {count} user(s)"))
