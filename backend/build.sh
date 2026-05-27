#!/usr/bin/env bash
set -o errexit

pip install -r requirements-prod.txt
python manage.py collectstatic --noinput
python manage.py migrate --noinput

if [ "${RUN_SEED:-}" = "1" ]; then
  python manage.py seed_rbac_users || true
fi
