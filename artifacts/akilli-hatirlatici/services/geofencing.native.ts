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

import type { AppSettings, Task } from '@/types/app';

const TASK_NAME = 'AKILLI_HATIRLATICI_GEOFENCE';
const REGISTRY_KEY = 'geofence-registry-v1';
const TRIGGERED_KEY = 'geofence-triggered-v1';

export interface GeofenceEntry {
  taskId: string;
  title: string;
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
    const entry = registry.find((e) => e.taskId === region.identifier);
    if (!entry) return;

    if (eventType === Location.GeofencingEventType.Enter) {
      if (triggered.includes(entry.taskId)) return;

      // Group tasks at the same approximate location into one notification.
      const sameSpot = registry.filter(
        (e) =>
          !triggered.includes(e.taskId) &&
          Math.abs(e.latitude - entry.latitude) < 0.0002 &&
          Math.abs(e.longitude - entry.longitude) < 0.0002,
      );

      const title =
        sameSpot.length > 1
          ? `📍 ${sameSpot.length} görev bu konumda`
          : `📍 ${entry.categoryName}`;

      const body =
        sameSpot.length > 1
          ? sameSpot.map((e) => `• ${e.title}`).join('\n')
          : `${entry.title} — Bu konumda yapman gereken görevler var.`;

      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: { taskId: entry.taskId, geofence: true },
        },
        trigger: null,
      });

      const newTriggered = [...triggered, ...sameSpot.map((e) => e.taskId)];
      await AsyncStorage.setItem(TRIGGERED_KEY, JSON.stringify(newTriggered));
    } else if (eventType === Location.GeofencingEventType.Exit) {
      // Reset triggered flag so the notification fires again on next entry.
      const sameSpot = registry.filter(
        (e) =>
          Math.abs(e.latitude - entry.latitude) < 0.0002 &&
          Math.abs(e.longitude - entry.longitude) < 0.0002,
      );
      const resetIds = sameSpot.map((e) => e.taskId);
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
  categories: { id: string; name: string }[],
): Promise<void> {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(TASK_NAME);
    if (!settings.locationReminders) {
      if (isRegistered) await Location.stopGeofencingAsync(TASK_NAME);
      return;
    }

    // Collect active tasks that have a location reminder (iOS limit: 20).
    const eligible = tasks
      .filter((t) => !t.completed && t.locationReminder)
      .slice(0, 20);

    // Always update the registry so the background task has fresh data.
    const registry: GeofenceEntry[] = eligible.map((t) => ({
      taskId: t.id,
      title: t.title,
      categoryName:
        categories.find((c) => c.id === t.categoryId)?.name ?? 'Hatırlatma',
      latitude: t.locationReminder!.latitude,
      longitude: t.locationReminder!.longitude,
      radius: t.locationReminder!.radius,
    }));
    await AsyncStorage.setItem(REGISTRY_KEY, JSON.stringify(registry));

    // Clean up triggered state for tasks no longer in the registry.
    const registryIds = registry.map((e) => e.taskId);
    const triggeredRaw = await AsyncStorage.getItem(TRIGGERED_KEY);
    if (triggeredRaw) {
      const triggered: string[] = JSON.parse(triggeredRaw);
      const cleaned = triggered.filter((id) => registryIds.includes(id));
      await AsyncStorage.setItem(TRIGGERED_KEY, JSON.stringify(cleaned));
    }

    if (eligible.length === 0) {
      if (isRegistered) await Location.stopGeofencingAsync(TASK_NAME);
      return;
    }

    // Verify we have background location permission.
    const { status } = await Location.getBackgroundPermissionsAsync();
    if (status !== 'granted') return;

    const regions: Location.LocationRegion[] = eligible.map((t) => ({
      identifier: t.id,
      latitude: t.locationReminder!.latitude,
      longitude: t.locationReminder!.longitude,
      radius: t.locationReminder!.radius,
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
