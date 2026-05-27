from audit.models import ActivityLog
from users.models import User


def log_activity(user, action, message, entity_type="", entity_id=None, metadata=None):
    """Record an auditable action (server-side only)."""
    ActivityLog.objects.create(
        user=user,
        action=action,
        entity_type=entity_type or "",
        entity_id=entity_id,
        message=message,
        metadata=metadata or {},
    )


def activity_to_dict(entry):
    return {
        "id": entry.id,
        "userId": entry.user_id,
        "userName": entry.user.name if entry.user else "System",
        "action": entry.action,
        "entityType": entry.entity_type,
        "entityId": entry.entity_id,
        "message": entry.message,
        "metadata": entry.metadata,
        "createdAt": entry.created_at.isoformat(),
    }
