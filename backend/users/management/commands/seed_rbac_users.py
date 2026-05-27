from django.core.management.base import BaseCommand

from users.models import User, UserRole


class Command(BaseCommand):
    help = "Seed one user per RBAC role (password: demo1234)"

    def handle(self, *args, **options):
        password = "demo1234"
        accounts = [
            ("Super Admin", "superadmin@example.com", UserRole.SUPERADMIN, "#8b5cf6"),
            ("Pat Lead", "lead@example.com", UserRole.PROJECT_LEAD, "#3b82f6"),
            ("Dev User", "developer@example.com", UserRole.DEVELOPER, "#10b981"),
            ("Client User", "client@example.com", UserRole.CLIENT, "#f59e0b"),
        ]

        for name, email, role, color in accounts:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={"name": name, "role": role, "avatar_color": color},
            )
            if not created:
                user.name = name
                user.role = role
                user.avatar_color = color
            user.set_password(password)
            user.save()
            self.stdout.write(f"  {email} -> {role}")

        self.stdout.write(self.style.SUCCESS(f"\nAll accounts use password: {password}"))
