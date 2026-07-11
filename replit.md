# Akıllı Hatırlatıcı

A Turkish-language personal task/reminder manager mobile app (Expo) — daily tasks, a calendar view, shopping lists, recurring maintenance routines, and private-lesson income stats.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000, currently just a health-check stub, unused by the mobile app)
- `pnpm --filter @workspace/akilli-hatirlatici run dev` — run the Expo mobile app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (unused stub — not wired to the mobile app)
- DB: PostgreSQL + Drizzle ORM (unused by the mobile app)
- Mobile: Expo (SDK 54) + Expo Router, AsyncStorage for local persistence, expo-notifications for local reminders
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/akilli-hatirlatici` — the Expo mobile app (the actual product)
  - `contexts/AppContext.tsx` — single source of truth: app state, AsyncStorage persistence, task/routine/shopping-list logic, notification scheduling
  - `types/app.ts` — data model (Task, Category, ShoppingList, Routine, AppSettings)
  - `app/(tabs)/` — 5 tabs (Ana/Home, Takvim/Calendar, Listeler/Lists, İstatistikler/Stats, Ayarlar/Settings)
  - `app/new-task.tsx` — modal task-creation form, `components/Onboarding.tsx` — first-run intro gate
  - `constants/colors.ts` — indigo/violet theme tokens (light + dark)

## Architecture decisions

- Ported from a user-supplied standalone Expo app of the same name; the original's optional Supabase cloud-sync was dropped (no backend/integration in this workspace) — persistence is AsyncStorage-only.
- Onboarding is a plain component conditionally rendered in the root layout (gated on `settings.onboardingDone`), not an Expo Router route — keeps navigation state simple.
- Notification scheduling is best-effort and non-blocking: failures never prevent a task from saving (see `services/notifications.ts`).

## Product

- Ana (Home): today's task list with progress ring, Bugün/Yaklaşanlar/Tümü filters, overdue section.
- Takvim (Calendar): month grid with category-colored dots, tap a day to see its tasks.
- Listeler (Lists): shopping lists (add/toggle/delete items and lists) and recurring maintenance routines ("Şimdi yaptım" to log completion).
- İstatistikler (Stats): private-lesson income totals (today/month/year/all, via `lessonFee` on tasks), task completion stats, 7-day completion bar chart.
- Ayarlar (Settings): theme, notifications + snooze minutes, task display toggles, location permission check, reset/reload sample data.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `expo-notifications` is required for local task reminders and is not part of the default Expo scaffold — already added to `package.json`.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
