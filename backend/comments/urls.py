from django.urls import path

from comments import views

urlpatterns = [
    path("create/", views.comment_create, name="comment-create"),
    path("task/<int:task_id>/", views.comments_by_task, name="comments-by-task"),
    path("delete/<int:comment_id>/", views.comment_delete, name="comment-delete"),
]
