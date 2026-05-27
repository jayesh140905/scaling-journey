from users.serializers import user_to_dict


def comment_to_dict(comment):
    return {
        "id": comment.id,
        "userId": comment.user_id,
        "taskId": comment.task_id,
        "message": comment.message,
        "content": comment.message,
        "createdAt": comment.created_at.isoformat(),
        "user": user_to_dict(comment.user),
    }
