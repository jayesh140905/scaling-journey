from django.urls import path

from users import rbac_views, views

urlpatterns = [
    path("", views.user_list, name="user-list"),
    path("create/", views.user_create, name="user-create"),
    path("<int:user_id>/", views.user_detail, name="user-detail"),
    path("update/<int:user_id>/", views.user_update, name="user-update"),
    path("delete/<int:user_id>/", views.user_delete, name="user-delete"),
    path("assign-role/<int:user_id>/", rbac_views.assign_role, name="assign-role"),
    path("hierarchy/", rbac_views.hierarchy_rules, name="hierarchy-rules"),
    path("activity/", rbac_views.activity_list, name="activity-list"),
]
