from django.urls import path

from raci import views

urlpatterns = [
    path("project/<int:project_id>/", views.raci_matrix, name="raci-matrix"),
    path("project/<int:project_id>/rows/", views.raci_row_create, name="raci-row-create"),
    path(
        "project/<int:project_id>/rows/<int:row_id>/",
        views.raci_row_delete,
        name="raci-row-delete",
    ),
    path(
        "project/<int:project_id>/rows/<int:row_id>/assignments/",
        views.raci_row_assignments_set,
        name="raci-row-assignments-set",
    ),
]
