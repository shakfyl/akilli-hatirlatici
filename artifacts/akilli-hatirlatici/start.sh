#!/usr/bin/env bash

cd "$(dirname "$0")"

# Expo önbelleğini temizle
rm -rf .expo

# Sabit tünel alt alanı: REPL_ID'nin ilk 8 karakterinden türetilir.
# Bu sayede her yeniden başlatmada aynı exp://... URL'si oluşur.
REPL_SHORT="${REPL_ID:0:8}"
export EXPO_TUNNEL_SUBDOMAIN="akilli-${REPL_SHORT:-replit}"

# Expo'yu doğrudan çalıştır (exec ile workflow PID'i Expo'ya devredilir)
exec pnpm exec expo start --go --tunnel --clear --port "${PORT:-8080}"
