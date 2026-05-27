from django.core.management.base import BaseCommand

from users.models import User


class Command(BaseCommand):
    help = "Set password 'demo1234' on all users without a password (for existing databases)"

    def handle(self, *args, **options):
        password = "demo1234"
        count = 0
        for user in User.objects.all():
            if not user.password:
                user.set_password(password)
                user.save(update_fields=["password"])
                count += 1
        self.stdout.write(
            self.style.SUCCESS(f"Updated {count} user(s). Login with password: {password}")
        )
