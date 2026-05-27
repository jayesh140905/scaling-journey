from django.contrib.auth.hashers import check_password, make_password
from django.db import models


class UserRole(models.TextChoices):
    SUPERADMIN = "SUPERADMIN", "Super Admin"
    PROJECT_LEAD = "PROJECT_LEAD", "Project Lead"
    DEVELOPER = "DEVELOPER", "Developer"
    CLIENT = "CLIENT", "Client"


AVATAR_COLORS = [
    "#3b82f6",
    "#10b981",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
    "#ec4899",
    "#06b6d4",
]


class User(models.Model):
    name = models.CharField(max_length=150)
    email = models.EmailField(unique=True)
    role = models.CharField(
        max_length=20,
        choices=UserRole.choices,
        default=UserRole.CLIENT,
    )
    avatar_initials = models.CharField(max_length=4, blank=True)
    avatar_color = models.CharField(max_length=7, default=AVATAR_COLORS[0])
    image = models.URLField(blank=True, default="")
    password = models.CharField(max_length=128, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name

    def set_password(self, raw_password):
        self.password = make_password(raw_password)

    def check_password(self, raw_password):
        if not self.password:
            return False
        return check_password(raw_password, self.password)

    def save(self, *args, **kwargs):
        if not self.avatar_initials and self.name:
            parts = self.name.strip().split()
            if len(parts) >= 2:
                self.avatar_initials = (parts[0][0] + parts[-1][0]).upper()
            elif parts:
                self.avatar_initials = parts[0][:2].upper()
        if not self.avatar_color:
            self.avatar_color = AVATAR_COLORS[self.pk % len(AVATAR_COLORS) if self.pk else 0]
        super().save(*args, **kwargs)
