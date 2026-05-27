from django.urls import path

from tasks import subtask_views, views

urlpatterns = [
    path("", views.task_list, name="task-list"),
    path("create/", views.task_create, name="task-create"),
    path("search/", views.task_search, name="task-search"),
    path("my/", views.my_tasks, name="my-tasks"),
    path("overdue/", views.overdue_tasks, name="overdue-tasks"),
    path("project/<int:project_id>/", views.tasks_by_project, name="tasks-by-project"),
    path("<int:task_id>/subtasks/create/", subtask_views.subtask_create, name="subtask-create"),
    path("<int:task_id>/subtasks/", subtask_views.subtasks_by_task, name="subtasks-by-task"),
    path("update/<int:task_id>/", views.task_update, name="task-update"),
    path("status/<int:task_id>/", views.task_status_update, name="task-status-update"),
    path("delete/<int:task_id>/", views.task_delete, name="task-delete"),
    path("<int:task_id>/", views.task_detail, name="task-detail"),
    path("subtasks/update/<int:subtask_id>/", subtask_views.subtask_update, name="subtask-update"),
    path("subtasks/delete/<int:subtask_id>/", subtask_views.subtask_delete, name="subtask-delete"),
]
