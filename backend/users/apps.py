from django.apps import AppConfig


class UsersConfig(AppConfig):
    name = 'users'

    def ready(self):
        try:
            from .models import User, UserRole

            if not User.objects.filter(role=UserRole.SUPERADMIN).exists():
                user = User(
                    name="System Admin",
                    email="admin@pmo.local",
                    role=UserRole.SUPERADMIN,
                )
                user.set_password("Admin@123")
                user.save()
                print("Bootstrap superadmin created")

        except Exception as e:
            print(f"Bootstrap superadmin creation skipped: {e}")