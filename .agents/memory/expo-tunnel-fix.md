---
name: Expo tunnel fix for Replit
description: Why --localhost + REPLIT_EXPO_DEV_DOMAIN fails for physical iPhone connections and how --tunnel fixes it.
---

## The Rule
Always use `--tunnel` (Expo's ngrok tunnel) for Expo Go + physical device connectivity on Replit.
Never use `--localhost` + `REACT_NATIVE_PACKAGER_HOSTNAME=$REPLIT_EXPO_DEV_DOMAIN` for physical device testing.

**Why:**
`*.expo.pike.replit.dev` proxy is only reachable from Replit's own infrastructure (internal curl works fine).
External devices (iPhones) cannot reach it — they get Replit's placeholder HTML (404) or "Could not connect to development server".

**How to apply:**
- Dev script: `EXPO_PUBLIC_DOMAIN=$REPLIT_DEV_DOMAIN EXPO_PUBLIC_REPL_ID=$REPL_ID bash start.sh`
- Remove `EXPO_PACKAGER_PROXY_URL` and `REACT_NATIVE_PACKAGER_HOSTNAME` env vars from dev script when using tunnel
- `start.sh` runs `pnpm exec expo start --port $PORT --go --tunnel`
- `@expo/ngrok` must be in devDependencies (already is in this project)
- Tunnel URL changes on every restart — always read from logs, never hardcode

## Pre-warming
First iOS bundle build takes 15–20s. Replit proxy (when used) times out before Metro finishes.
Solution: `start.sh` hits `http://localhost:$PORT/...entry.bundle?platform=ios&...` directly after Metro is ready.
This caches the bundle so Expo Go gets it in <500ms.
The pre-warm curl hits Metro directly (localhost), independent of whether tunnel or proxy is used.

## Tunnel URL
Format: `exp://xxxxx-anonymous-8080.exp.direct`
Changes every workflow restart. Read from Metro stdout.
