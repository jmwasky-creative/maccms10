#!/bin/bash
set -euo pipefail
source /Volumes/Work/docker/env.sh
CF=/Volumes/Work/docker/bin/cloudflared
LOG=/Volumes/Work/docker/apps/maccms10/tunnel.log
PIDF=/Volumes/Work/docker/apps/maccms10/tunnel.pid
if [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null; then
  echo "隧道已在跑 pid=$(cat "$PIDF")，日志: $LOG"
  grep -Eo 'https://[-a-z0-9]+\.trycloudflare\.com' "$LOG" | tail -1 || true
  exit 0
fi
nohup "$CF" tunnel --url http://127.0.0.1:8013 >"$LOG" 2>&1 &
echo $! >"$PIDF"
echo "已启动 cloudflared pid=$(cat "$PIDF")"
# wait for URL
for i in $(seq 1 30); do
  URL=$(grep -Eo 'https://[-a-z0-9]+\.trycloudflare\.com' "$LOG" 2>/dev/null | head -1 || true)
  if [ -n "$URL" ]; then
    echo "$URL" | tee /Volumes/Work/docker/apps/maccms10/public-url.txt
    exit 0
  fi
  sleep 1
done
echo "未在 30s 内拿到 URL，看日志: $LOG"
tail -30 "$LOG" || true
exit 1
