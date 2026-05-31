from django.db import models

from projects.models import Project
from tasks.models import Task
from users.models import User


class RACIRole(models.TextChoices):
    RESPONSIBLE = "R", "Responsible"
    ACCOUNTABLE = "A", "Accountable"
    CONSULTED = "C", "Consulted"
    INFORMED = "I", "Informed"


class RACIRow(models.Model):
    """A row in the project RACI matrix (module, feature, or linked task)."""

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="raci_rows")
    title = models.CharField(max_length=255)
    task = models.ForeignKey(
        Task,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="raci_rows",
    )
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return f"{self.title} ({self.project_id})"


class RACIAssignment(models.Model):
    """One user assigned to one RACI role on one matrix row (multiple users per role)."""

    row = models.ForeignKey(RACIRow, on_delete=models.CASCADE, related_name="assignments")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="raci_assignments")
    role = models.CharField(max_length=1, choices=RACIRole.choices)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("row", "user", "role")

    def __str__(self):
        return f"{self.user_id} → {self.role} on row {self.row_id}"
