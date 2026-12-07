#!/bin/bash
set -euo pipefail
source /Volumes/Work/docker/env.sh
cd "$(dirname "$0")"
set -a; source ./.env; set +a
# ensure mounts
if [ ! -d /Volumes/Work ]; then echo "请先挂载 Work 盘"; exit 1; fi
if [ ! -d /Volumes/DockerData ]; then
  hdiutil attach /Volumes/Work/docker/DockerData.sparsebundle -mountpoint /Volumes/DockerData
fi
colima status >/dev/null 2>&1 || colima start
docker --context colima network create maccms_net 2>/dev/null || true
docker --context colima volume create maccms_mysql 2>/dev/null || true
docker --context colima volume create maccms_html 2>/dev/null || true
if ! docker --context colima ps -a --format '{{.Names}}' | grep -qx maccms-db; then
  docker --context colima run -d --name maccms-db --network maccms_net --restart unless-stopped \
    -e MYSQL_ROOT_PASSWORD="$MYSQL_ROOT_PASSWORD" -e MYSQL_DATABASE="$MYSQL_DATABASE" \
    -e MYSQL_USER="$MYSQL_USER" -e MYSQL_PASSWORD="$MYSQL_PASSWORD" -e TZ=Asia/Shanghai \
    -v maccms_mysql:/var/lib/mysql mariadb:10.11 \
    --character-set-server=utf8mb4 --collation-server=utf8mb4_unicode_ci
else
  docker --context colima start maccms-db 2>/dev/null || true
fi
if ! docker --context colima ps -a --format '{{.Names}}' | grep -qx maccms; then
  docker --context colima run -d --name maccms --network maccms_net --restart unless-stopped \
    -p 8013:80 -v maccms_html:/var/www/html -e TZ=Asia/Shanghai maccms10-php:7.4
else
  docker --context colima start maccms 2>/dev/null || true
fi
echo "本地: http://127.0.0.1:8013/"
