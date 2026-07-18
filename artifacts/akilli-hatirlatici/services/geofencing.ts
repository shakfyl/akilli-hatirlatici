// Web stub — geofencing is a native-only feature.
// Metro resolves geofencing.native.ts on iOS/Android automatically.

import type { Task, AppSettings } from '@/types/app';

export async function syncGeofencing(
  _tasks: Task[],
  _settings: AppSettings,
  _categories: { id: string; name: string }[],
): Promise<void> {
  // No-op on web.
}

export async function stopGeofencing(): Promise<void> {
  // No-op on web.
}
