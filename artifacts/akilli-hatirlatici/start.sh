#!/usr/bin/env bash
set -e

cd "$(dirname "$0")"

# Eski işlemleri temizle
pkill -f "expo start" 2>/dev/null || true
pkill -f metro 2>/dev/null || true
pkill -f ngrok 2>/dev/null || true
sleep 2

# Expo önbelleğini temizle
rm -rf .expo

# Expo'yu doğrudan çalıştır (exec = script bitince process ölmez)
exec pnpm exec expo start --go --tunnel --clear --port "${PORT:-8080}"
