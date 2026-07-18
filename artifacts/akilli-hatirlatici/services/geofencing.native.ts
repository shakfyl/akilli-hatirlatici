/**
 * Native geofencing service using expo-location + expo-task-manager.
 *
 * This file is loaded only on iOS/Android (Metro resolves .native.ts first).
 * The task definition MUST run synchronously at module load — before any
 * React rendering — so the OS can wake the app into the background task.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';

import type { AppSettings, Category, Task } from '@/types/app';

const TASK_NAME = 'AKILLI_HATIRLATICI_GEOFENCE';
const REGISTRY_KEY = 'geofence-registry-v1';
const TRIGGERED_KEY = 'geofence-triggered-v1';

export interface GeofenceEntry {
  /** taskId for task entries, categoryId for category entries */
  id: string;
  kind: 'task' | 'category';
  title: string;
  categoryId?: string;
  categoryName: string;
  latitude: number;
  longitude: number;
  radius: number;
}

// ---------------------------------------------------------------------------
// Background task — runs even when the app is closed.
// This registration must be synchronous and happen at module-load time.
// ---------------------------------------------------------------------------
TaskManager.defineTask(TASK_NAME, async ({ data, error }: TaskManager.TaskManagerTaskBody) => {
  if (error) return;
  if (!data) return;

  const { eventType, region } = data as {
    eventType: Location.GeofencingEventType;
    region: Location.LocationRegion;
  };

  try {
    const [registryRaw, triggeredRaw] = await Promise.all([
      AsyncStorage.getItem(REGISTRY_KEY),
      AsyncStorage.getItem(TRIGGERED_KEY),
    ]);

    const registry: GeofenceEntry[] = registryRaw ? JSON.parse(registryRaw) : [];
    const triggered: string[] = triggeredRaw ? JSON.parse(triggeredRaw) : [];
    const entry = registry.find((e) => e.id === region.identifier);
    if (!entry) return;

    if (eventType === Location.GeofencingEventType.Enter) {
      if (triggered.includes(entry.id)) return;

      let title: string;
      let body: string;

      if (entry.kind === 'category') {
        // For category entries, show all tasks in that category
        const storageRaw = await AsyncStorage.getItem('akilli-hatirlatici-v1');
        const storage = storageRaw ? JSON.parse(storageRaw) : null;
        const tasks: Task[] = storage?.tasks ?? [];
        const pending = tasks.filter(
          (t) => !t.completed && t.categoryId === entry.categoryId,
        );
        title = `📍 ${entry.categoryName}`;
        body =
          pending.length > 0
            ? `${pending.length} bekleyen görev:\n${pending
                .slice(0, 3)
                .map((t) => `• ${t.title}`)
                .join('\n')}${pending.length > 3 ? `\n+ ${pending.length - 3} tane daha` : ''}`
            : `${entry.categoryName} konumundasın.`;
      } else {
        // Task-based geofence — group nearby task entries
        const sameSpot = registry.filter(
          (e) =>
            e.kind === 'task' &&
            !triggered.includes(e.id) &&
            Math.abs(e.latitude - entry.latitude) < 0.0002 &&
            Math.abs(e.longitude - entry.longitude) < 0.0002,
        );
        title =
          sameSpot.length > 1
            ? `📍 ${sameSpot.length} görev bu konumda`
            : `📍 ${entry.categoryName}`;
        body =
          sameSpot.length > 1
            ? sameSpot.map((e) => `• ${e.title}`).join('\n')
            : `${entry.title} — Bu konumda yapman gereken görev var.`;

        const newTriggered = [...triggered, ...sameSpot.map((e) => e.id)];
        await AsyncStorage.setItem(TRIGGERED_KEY, JSON.stringify(newTriggered));
      }

      await Notifications.scheduleNotificationAsync({
        content: { title, body, data: { id: entry.id, kind: entry.kind, geofence: true } },
        trigger: null,
      });

      if (entry.kind === 'category') {
        await AsyncStorage.setItem(TRIGGERED_KEY, JSON.stringify([...triggered, entry.id]));
      }
    } else if (eventType === Location.GeofencingEventType.Exit) {
      // Reset triggered flag so the notification fires again on next entry.
      const sameSpot = registry.filter(
        (e) =>
          Math.abs(e.latitude - entry.latitude) < 0.0002 &&
          Math.abs(e.longitude - entry.longitude) < 0.0002,
      );
      const resetIds = sameSpot.map((e) => e.id);
      const newTriggered = triggered.filter((id) => !resetIds.includes(id));
      await AsyncStorage.setItem(TRIGGERED_KEY, JSON.stringify(newTriggered));
    }
  } catch {
    // Background task failures must never crash.
  }
});

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export async function syncGeofencing(
  tasks: Task[],
  settings: AppSettings,
  categories: Category[],
): Promise<void> {
  try {
    // When disabled, do NOT call any location APIs — calling them without the
    // proper Info.plist keys (e.g. in Expo Go) throws an NSLocation error.
    // AppContext already guards this call behind `locationReminders === true`,
    // so this branch is a safety net only.
    if (!settings.locationReminders) return;

    // Guard: require at least foreground permission before any location API.
    const { status: fgStatus } = await Location.getForegroundPermissionsAsync();
    if (fgStatus !== 'granted') return;

    // ── Build registry ──────────────────────────────────────────────────────

    // Task-based entries (iOS limit shared with category entries = 20 total)
    const eligibleTasks = tasks
      .filter((t) => !t.completed && t.locationReminder)
      .slice(0, 10);

    const taskEntries: GeofenceEntry[] = eligibleTasks.map((t) => ({
      id: t.id,
      kind: 'task',
      title: t.title,
      categoryId: t.categoryId,
      categoryName: categories.find((c) => c.id === t.categoryId)?.name ?? 'Hatırlatma',
      latitude: t.locationReminder!.latitude,
      longitude: t.locationReminder!.longitude,
      radius: t.locationReminder!.radius,
    }));

    // Category-based entries (one per category, max 10)
    const categoryEntries: GeofenceEntry[] = categories
      .filter((c) => c.locationReminder)
      .slice(0, 10)
      .map((c) => ({
        id: `cat_${c.id}`,
        kind: 'category',
        title: c.name,
        categoryId: c.id,
        categoryName: c.name,
        latitude: c.locationReminder!.latitude,
        longitude: c.locationReminder!.longitude,
        radius: c.locationReminder!.radius,
      }));

    const registry: GeofenceEntry[] = [...taskEntries, ...categoryEntries];
    await AsyncStorage.setItem(REGISTRY_KEY, JSON.stringify(registry));

    // Clean up triggered state for entries no longer in the registry.
    const registryIds = registry.map((e) => e.id);
    const triggeredRaw = await AsyncStorage.getItem(TRIGGERED_KEY);
    if (triggeredRaw) {
      const triggered: string[] = JSON.parse(triggeredRaw);
      const cleaned = triggered.filter((id) => registryIds.includes(id));
      await AsyncStorage.setItem(TRIGGERED_KEY, JSON.stringify(cleaned));
    }

    if (registry.length === 0) {
      const isRegistered = await TaskManager.isTaskRegisteredAsync(TASK_NAME);
      if (isRegistered) await Location.stopGeofencingAsync(TASK_NAME);
      return;
    }

    // Verify background permission for actual geofencing.
    const { status: bgStatus } = await Location.getBackgroundPermissionsAsync();
    if (bgStatus !== 'granted') return;

    const regions: Location.LocationRegion[] = registry.map((e) => ({
      identifier: e.id,
      latitude: e.latitude,
      longitude: e.longitude,
      radius: e.radius,
      notifyOnEnter: true,
      notifyOnExit: true,
    }));

    await Location.startGeofencingAsync(TASK_NAME, regions);
  } catch {
    // Geofencing failures must never affect task persistence.
  }
}

export async function stopGeofencing(): Promise<void> {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(TASK_NAME);
    if (isRegistered) await Location.stopGeofencingAsync(TASK_NAME);
  } catch {}
}
