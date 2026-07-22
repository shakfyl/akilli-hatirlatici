#!/bin/bash
PORT=${PORT:-8080}

# Tunnel modunda başlat — Replit proxy'si iPhone'dan erişilemiyor
pnpm exec expo start --port "$PORT" --go --tunnel &
METRO_PID=$!

# Metro hazır olana kadar bekle (max 90 saniye)
echo "[start.sh] Metro + tünel bekleniyor..."
for i in $(seq 1 90); do
  if curl -sf "http://localhost:$PORT/status" > /dev/null 2>&1; then
    echo "[start.sh] Metro hazır ($i saniye)"
    break
  fi
  sleep 1
done

# iOS bundle'ı önceden ısıt (doğrudan localhost üzerinden — tünel URL'inden bağımsız)
BUNDLE_PATH="node_modules/.pnpm/expo-router@6.0.24_@types+react-dom@19.1.11_@types+react@19.1.17__@types+react@19.1.17__c289c0218f446f5969794daa94e36b65/node_modules/expo-router/entry.bundle"
BUNDLE_PARAMS="platform=ios&dev=true&hot=false&lazy=true&transform.engine=hermes&transform.bytecode=1&transform.routerRoot=app&transform.reactCompiler=true&unstable_transformProfile=hermes-stable"

echo "[start.sh] iOS bundle ısıtılıyor..."
curl -sf "http://localhost:$PORT/$BUNDLE_PATH?$BUNDLE_PARAMS" -o /dev/null --max-time 120 && \
  echo "[start.sh] iOS bundle hazır!" || \
  echo "[start.sh] iOS bundle ısıtma bitti"

wait $METRO_PID
