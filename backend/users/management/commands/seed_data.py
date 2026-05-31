from datetime import date, timedelta

from django.core.management.base import BaseCommand

from comments.models import Comment
from projects.models import Project, ProjectMember, ProjectPriority, ProjectStatus
from tasks.models import Task, TaskPriority, TaskStatus, TaskType
from users.models import User, UserRole


class Command(BaseCommand):
    help = "Seed sample users, projects, tasks, and comments"

    def handle(self, *args, **options):
        if User.objects.exists():
            self.stdout.write(self.style.WARNING("Database already has data. Skipping seed."))
            return

        demo_password = "demo1234"
        users = []
        for name, email, role, color in [
            ("Alex Smith", "alexsmith@example.com", UserRole.DEVELOPER, "#3b82f6"),
            ("John Warrel", "johnwarrel@example.com", UserRole.MEMBER, "#10b981"),
            ("Oliver Watts", "oliverwatts@example.com", UserRole.ADMIN, "#8b5cf6"),
        ]:
            u = User(name=name, email=email, role=role, avatar_color=color)
            u.set_password(demo_password)
            u.save()
            users.append(u)

        self.stdout.write(
            self.style.SUCCESS(
                f"Demo login: any seeded email with password '{demo_password}'"
            )
        )

        project = Project.objects.create(
            title="LaunchPad CRM",
            description="A next-gen CRM for startups to manage pipelines and automation.",
            status=ProjectStatus.ACTIVE,
            priority=ProjectPriority.HIGH,
            progress=65,
            start_date=date.today() - timedelta(days=30),
            end_date=date.today() + timedelta(days=120),
            team_lead=users[2],
        )
        for u in users:
            ProjectMember.objects.get_or_create(user=u, project=project)

        tasks_data = [
            ("Design Dashboard UI", TaskType.FEATURE, TaskStatus.IN_PROGRESS, TaskPriority.HIGH, users[0]),
            ("Integrate Email API", TaskType.TASK, TaskStatus.TODO, TaskPriority.MEDIUM, users[1]),
            ("Fix Duplicate Contact Bug", TaskType.BUG, TaskStatus.TODO, TaskPriority.HIGH, users[0]),
        ]
        created_tasks = []
        for title, ttype, status, priority, assignee in tasks_data:
            t = Task.objects.create(
                title=title,
                description=f"Work item: {title}",
                type=ttype,
                status=status,
                priority=priority,
                project=project,
                due_date=date.today() + timedelta(days=14),
            )
            t.assignees.add(assignee)
            created_tasks.append(t)

        Comment.objects.create(
            user=users[0],
            task=created_tasks[0],
            message="Started wireframes for the dashboard layout.",
        )

        Project.objects.create(
            title="Brand Identity Overhaul",
            description="Rebranding with cohesive color palettes and typography.",
            status=ProjectStatus.ON_HOLD,
            priority=ProjectPriority.MEDIUM,
            progress=25,
            team_lead=users[2],
        )

        self.stdout.write(self.style.SUCCESS("Sample data created successfully."))
