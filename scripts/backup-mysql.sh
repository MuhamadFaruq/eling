#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
DB_NAME="${DB_NAME:-elingways}"
DB_USER="${DB_USER:-root}"
DB_PASSWORD="${MYSQL_ROOT_PASSWORD:-${DB_PASSWORD:-}}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
OUT_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"

if command -v docker >/dev/null 2>&1 && docker compose ps --status running mysql >/dev/null 2>&1; then
  echo "[Backup] Dumping MySQL via Docker container..."
  if [ -n "${DB_PASSWORD}" ]; then
    docker compose exec -T mysql mysqldump -u"${DB_USER}" -p"${DB_PASSWORD}" --single-transaction --routines --triggers "${DB_NAME}" | gzip -9 > "${OUT_FILE}"
  else
    docker compose exec -T mysql mysqldump -u"${DB_USER}" --single-transaction --routines --triggers "${DB_NAME}" | gzip -9 > "${OUT_FILE}"
  fi
else
  echo "[Backup] Dumping local MySQL..."
  if [ -n "${DB_PASSWORD}" ]; then
    mysqldump -h "${DB_HOST:-127.0.0.1}" -P "${DB_PORT:-3306}" -u"${DB_USER}" -p"${DB_PASSWORD}" --single-transaction --routines --triggers "${DB_NAME}" | gzip -9 > "${OUT_FILE}"
  else
    mysqldump -h "${DB_HOST:-127.0.0.1}" -P "${DB_PORT:-3306}" -u"${DB_USER}" --single-transaction --routines --triggers "${DB_NAME}" | gzip -9 > "${OUT_FILE}"
  fi
fi

find "${BACKUP_DIR}" -type f -name "${DB_NAME}_*.sql.gz" -mtime +"${RETENTION_DAYS}" -delete
echo "[Backup] Completed: ${OUT_FILE}"
