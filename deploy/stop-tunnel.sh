#!/bin/bash
set -euo pipefail
PIDF=/Volumes/Work/docker/apps/maccms10/tunnel.pid
if [ -f "$PIDF" ]; then
  kill "$(cat "$PIDF")" 2>/dev/null || true
  rm -f "$PIDF"
fi
pkill -f 'cloudflared tunnel --url http://127.0.0.1:8013' 2>/dev/null || true
echo "临时公网隧道已停"
