import { Platform } from 'react-native';
import { Task } from '@/types/app';

export async function configureNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') {
    try {
      if (typeof Notification === 'undefined') return false;
      if (Notification.permission === 'granted') return true;
      if (Notification.permission === 'denied') return false;
      const result = await Notification.requestPermission();
      return result === 'granted';
    } catch {
      return false;
    }
  }
  try {
    const Notifications = await import('expo-notifications');
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('tasks', {
        name: 'Görev hatırlatmaları',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    const permission = await Notifications.getPermissionsAsync();
    if (permission.granted) return true;
    const request = await Notifications.requestPermissionsAsync();
    return request.granted;
  } catch {
    return false;
  }
}

export async function scheduleTaskNotification(task: Task) {
  if (Platform.OS === 'web') return;
  if (!task.notification) return;
  try {
    const Notifications = await import('expo-notifications');
    const granted = await configureNotifications();
    if (!granted) return;
    const date = new Date(`${task.date}T${task.time}:00`);
    if (date.getTime() <= Date.now()) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: task.title,
        body: `${task.time} • Hatırlatma zamanı`,
        data: { taskId: task.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
      },
    });
  } catch {
    // Scheduling failures should never block the task from being saved.
  }
}
