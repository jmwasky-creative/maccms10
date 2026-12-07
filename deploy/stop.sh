#!/bin/bash
set -euo pipefail
source /Volumes/Work/docker/env.sh
docker --context colima stop maccms maccms-db 2>/dev/null || true
echo "已停止 maccms / maccms-db"
