---
name: Expo Go dev-tunnel restarts reset AsyncStorage on physical devices
description: Restarting an Expo workflow mid-testing can make a physical device's Expo Go session appear to lose all its locally-stored data.
---

Replit's Expo dev server exposes a per-session tunnel subdomain
(`exp://<random-id>-00-<hash>.expo.pike.replit.dev`). When the workflow is
restarted (e.g. to pick up a dependency change or fix a Metro error), that
subdomain changes.

On a physical device running Expo Go, AsyncStorage/local data for a
dev-server-loaded (non-published) project is effectively scoped to that
session's connection. If the user has already opened the app on their phone
and entered real data (tasks, form entries, etc.) before you restart the
workflow, they will experience it as data loss: the old URL is gone, the new
URL loads a fresh empty app.

**Why:** unpublished Expo Go sessions don't have a stable app identity across
dev-tunnel restarts the way a real deployed/published app would.

**How to apply:** once a user says they've started entering real data into an
Expo Go session on their own device, avoid restarting that artifact's
workflow unless strictly necessary (dependency change, Metro crash) — per the
expo skill's HMR guidance. If a restart is unavoidable, warn the user first
that they'll need to reopen the app via the new link and re-enter anything
they added. For a permanent fix, point them at Replit's Expo Launch
(publishing) flow, which gives the app a stable identity independent of the
dev tunnel.
