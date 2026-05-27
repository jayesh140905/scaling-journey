from django.urls import path

from dashboard import views

urlpatterns = [
    path("stats/", views.dashboard_stats, name="dashboard-stats"),
    path("sidebar/", views.sidebar_data, name="sidebar-data"),
]
