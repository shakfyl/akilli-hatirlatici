#!/bin/bash
PORT=${PORT:-8080}

BUNDLE_PATH="node_modules/.pnpm/expo-router@6.0.24_@types+react-dom@19.1.11_@types+react@19.1.17__@types+react@19.1.17__c289c0218f446f5969794daa94e36b65/node_modules/expo-router/entry.bundle"
BUNDLE_PARAMS="platform=ios&dev=true&hot=false&lazy=true&transform.engine=hermes&transform.bytecode=1&transform.routerRoot=app&transform.reactCompiler=true&unstable_transformProfile=hermes-stable"

prewarm_ios() {
  echo "[start.sh] iOS bundle ısıtılıyor..."
  curl -sf "http://localhost:$PORT/$BUNDLE_PATH?$BUNDLE_PARAMS" \
    -o /dev/null --max-time 120 && \
    echo "[start.sh] iOS bundle hazır!" || \
    echo "[start.sh] iOS bundle ısıtma tamamlandı"
}

wait_for_metro() {
  for i in $(seq 1 90); do
    if curl -sf "http://localhost:$PORT/status" > /dev/null 2>&1; then
      echo "[start.sh] Metro hazır ($i saniye)"
      return 0
    fi
    # Metro prosesi ölmüş mü?
    if ! kill -0 "$1" 2>/dev/null; then
      echo "[start.sh] Metro prosesi kapandı"
      return 1
    fi
    sleep 1
  done
  echo "[start.sh] Metro timeout (90s)"
  return 1
}

ATTEMPT=0
while true; do
  ATTEMPT=$((ATTEMPT + 1))
  echo "[start.sh] Başlatılıyor (deneme $ATTEMPT)..."

  pnpm exec expo start --port "$PORT" --go --tunnel &
  METRO_PID=$!

  if wait_for_metro "$METRO_PID"; then
    # Metro hazır — iOS bundle'ı arka planda ısıt
    prewarm_ios &

    # Metro kapanana kadar bekle
    wait "$METRO_PID"
    EXIT_CODE=$?
    echo "[start.sh] Metro kapandı (exit=$EXIT_CODE). 10 saniye sonra yeniden başlıyor..."
    sleep 10
  else
    # Hazır olmadan çöktü
    kill "$METRO_PID" 2>/dev/null
    wait "$METRO_PID" 2>/dev/null
    echo "[start.sh] Yeniden deneniyor (15s)..."
    sleep 15
  fi
done
