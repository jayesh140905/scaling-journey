"""
Django settings for project management API backend.

Local dev: DEBUG=True, SQLite, no extra packages required.
Production: pip install -r requirements-prod.txt (whitenoise, gunicorn, Postgres).
"""

import os
from pathlib import Path
from django.contrib.auth.models import User

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.environ.get(
    "DJANGO_SECRET_KEY",
    "django-insecure-w79==d+s9re^p^-i9l68%a3&i3fvhfzqet=zl@6*bm)1fm56ru",
)

DEBUG = os.environ.get("DEBUG", "True").lower() in ("1", "true", "yes")

_default_hosts = "localhost,127.0.0.1,testserver"
ALLOWED_HOSTS = [
    h.strip() for h in os.environ.get("ALLOWED_HOSTS", _default_hosts).split(",") if h.strip()
]
_render_host = os.environ.get("RENDER_EXTERNAL_HOSTNAME")
if _render_host and _render_host not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append(_render_host)

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "core",
    "users",
    "projects",
    "tasks",
    "comments",
    "dashboard",
    "chatbot",
    "audit",
    "raci",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
]

# WhiteNoise is production-only; skip if not installed so local runserver always starts
try:
    import whitenoise  # noqa: F401

    MIDDLEWARE.append("whitenoise.middleware.WhiteNoiseMiddleware")
except ImportError:
    pass

MIDDLEWARE.extend(
    [
        "django.contrib.sessions.middleware.SessionMiddleware",
        "core.middleware.ApiAuthMiddleware",
        "django.middleware.common.CommonMiddleware",
        "django.middleware.csrf.CsrfViewMiddleware",
        "django.contrib.auth.middleware.AuthenticationMiddleware",
        "django.contrib.messages.middleware.MessageMiddleware",
        "django.middleware.clickjacking.XFrameOptionsMiddleware",
    ]
)

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}

_database_url = os.environ.get("DATABASE_URL")
if _database_url:
    try:
        import dj_database_url

        DATABASES["default"] = dj_database_url.config(
            default=_database_url,
            conn_max_age=600,
            ssl_require=not DEBUG,
        )
    except ImportError as exc:
        raise ImportError(
            "DATABASE_URL is set but dj-database-url is not installed. "
            "Run: pip install -r requirements-prod.txt"
        ) from exc

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# --- CORS (local Vite + optional Vercel frontend) ---
_default_cors = (
    "http://localhost:5173,http://127.0.0.1:5173,"
    "http://localhost:3000,http://127.0.0.1:3000"
)
CORS_ALLOWED_ORIGINS = [
    o.strip()
    for o in os.environ.get("CORS_ALLOWED_ORIGINS", _default_cors).split(",")
    if o.strip()
]

# e.g. FRONTEND_URL=https://your-app.vercel.app
_frontend_url = os.environ.get("FRONTEND_URL", "").strip()
if _frontend_url and _frontend_url not in CORS_ALLOWED_ORIGINS:
    CORS_ALLOWED_ORIGINS.append(_frontend_url)

# Allow all Vercel preview/production URLs when enabled (local API + Vercel UI)
if os.environ.get("CORS_ALLOW_VERCEL", "true").lower() in ("1", "true", "yes"):
    CORS_ALLOWED_ORIGIN_REGEXES = [
        r"^https://[\w-]+\.vercel\.app$",
    ]
else:
    CORS_ALLOWED_ORIGIN_REGEXES = []

CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_HEADERS = [
    "accept",
    "accept-encoding",
    "authorization",
    "content-type",
    "origin",
    "user-agent",
    "x-csrftoken",
    "x-requested-with",
]

CSRF_TRUSTED_ORIGINS = CORS_ALLOWED_ORIGINS.copy()
if _frontend_url:
    CSRF_TRUSTED_ORIGINS.append(_frontend_url)

# --- Session cookies ---
# Local Vite proxy (same origin): Lax + non-Secure
# Vercel HTTPS -> local HTTP API: set SESSION_COOKIE_CROSS_SITE=true (limited; see DEPLOY.md)
# Production API (HTTPS): set SESSION_COOKIE_CROSS_SITE=true
_cross_site = os.environ.get("SESSION_COOKIE_CROSS_SITE", "").lower() in ("1", "true", "yes")

if _cross_site:
    SESSION_COOKIE_SAMESITE = "None"
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SAMESITE = "None"
    CSRF_COOKIE_SECURE = True
else:
    SESSION_COOKIE_SAMESITE = "Lax"
    SESSION_COOKIE_SECURE = False
    CSRF_COOKIE_SAMESITE = "Lax"
    CSRF_COOKIE_SECURE = False

SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_AGE = 60 * 60 * 24 * 14  # 2 weeks

# Local dev: accept API calls from Vercel during testing (cookies may require HTTPS tunnel)
if DEBUG:
    CORS_ALLOW_ALL_ORIGINS = os.environ.get("CORS_ALLOW_ALL_ORIGINS", "").lower() in (
        "1",
        "true",
        "yes",
    )



if not User.objects.filter(username="admin").exists():
    User.objects.create_superuser(
        "admin",
        "admin@example.com",
        "admin123"
    )