from django.urls import path

from projects import views

urlpatterns = [
    path("", views.project_list, name="project-list"),
    path("create/", views.project_create, name="project-create"),
    path("search/", views.project_search, name="project-search"),
    path("<int:project_id>/assignees/", views.project_assignees, name="project-assignees"),
    path("<int:project_id>/", views.project_detail, name="project-detail"),
    path("update/<int:project_id>/", views.project_update, name="project-update"),
    path("delete/<int:project_id>/", views.project_delete, name="project-delete"),
]
