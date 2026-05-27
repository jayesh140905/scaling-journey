from django.urls import path

from users import auth_views, rbac_views

urlpatterns = [
    path("register/", auth_views.register, name="auth-register"),
    path("login/", auth_views.login, name="auth-login"),
    path("logout/", auth_views.logout, name="auth-logout"),
    path("me/", auth_views.me, name="auth-me"),
    path("permissions/", rbac_views.permissions_view, name="auth-permissions"),
]
