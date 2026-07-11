---
name: Porting a full pre-built Expo app into an artifact
description: Checklist and decisions for turning a user-uploaded standalone Expo app zip into a workspace Expo artifact.
---

When a user uploads a zip containing a complete, already-designed Expo app
(not a from-scratch build request), treat it as "recreate this inside the
workspace as an artifact," not a blank-slate design brief.

Key decisions that generalize:

- **Drop cloud/backend features the original app made optional** (e.g.
  Supabase sync) rather than porting dead code, unless the workspace already
  has the matching integration/secrets. Default new Expo builds to
  AsyncStorage-only persistence per the expo skill's first-build guidance.
- **Consolidate the original's scattered files** into fewer files matching
  the scaffold's conventions (single context file for state+persistence+logic,
  a small shared UI-kit file, one file per tab screen) — porting 1:1 file
  structure from a non-monorepo Expo project usually produces far more files
  than the scaffold's "minimize file count" guidance wants.
- **Check the artifact's package.json for missing native modules** the
  original app used (e.g. `expo-notifications`) — the scaffold's default
  dependency set does not include every commonly-used Expo module. Install
  via `CI=1 pnpm exec expo install <pkg>` (not plain `pnpm add`) so the
  SDK-compatible version is resolved, and check whether the workspace's other
  packages in that Expo app's package.json use `devDependencies` (not
  `dependencies`) for client-only libraries — `expo install` places new
  packages under `dependencies` by default, so move them to match.
- **Preserve the original visual identity** (palette, typography) by editing
  `constants/colors.ts` with the ported hex values, rather than inventing a
  new palette — this is a port, not a from-scratch creative brief.
