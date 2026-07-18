import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { seedData } from '@/data/seed';
import { configureNotifications, scheduleTaskNotification } from '@/services/notifications';
import { syncGeofencing } from '@/services/geofencing';
import {
  AppData,
  AppSettings,
  Category,
  Routine,
  ShoppingList,
  Task,
} from '@/types/app';
import { addDays, nextRepeatDate, today } from '@/utils/date';
import { generateId } from '@/utils/id';

const STORAGE_KEY = 'akilli-hatirlatici-v1';

type Ctx = {
  data: AppData;
  ready: boolean;
  dark: boolean;
  addTask: (t: Omit<Task, 'id' | 'createdAt' | 'completed'>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  addCategory: (c: Category) => void;
  setShoppingLists: (v: ShoppingList[]) => void;
  addShoppingList: (name: string) => void;
  deleteShoppingList: (id: string) => void;
  addRoutine: (title: string, intervalDays: number, categoryId: string) => void;
  deleteRoutine: (id: string) => void;
  completeRoutine: (id: string) => void;
  updateSettings: (s: Partial<AppSettings>) => void;
  resetData: () => void;
  reloadSamples: () => void;
};

const Context = createContext<Ctx>({} as Ctx);

// Defaults for new settings fields added after initial release.
function applySettingsDefaults(s: Partial<AppSettings>): AppSettings {
  return {
    theme: 'system',
    notifications: true,
    snoozeMinutes: 10,
    weekStartsMonday: true,
    showCompleted: true,
    onboardingDone: false,
    locationReminders: false,
    defaultRadius: 100,
    backgroundLocation: false,
    ...s,
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [data, setData] = useState<AppData>(seedData);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load persisted data.
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as AppData;
          // Merge in any new settings fields so old persisted data stays compatible.
          parsed.settings = applySettingsDefaults(parsed.settings);
          setData(parsed);
        }
      } catch {
        // Corrupt local storage falls back to seed data rather than crashing.
      } finally {
        setReady(true);
      }
    })();
  }, []);

  // Debounced persist.
  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
    }, 300);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [data, ready]);

  // Notification setup.
  useEffect(() => {
    if (ready && data.settings.onboardingDone && data.settings.notifications) {
      configureNotifications();
    }
  }, [ready, data.settings.onboardingDone, data.settings.notifications]);

  // Geofencing sync — runs whenever tasks or location settings change.
  useEffect(() => {
    if (!ready || !data.settings.onboardingDone || Platform.OS === 'web') return;
    syncGeofencing(data.tasks, data.settings, data.categories).catch(() => {});
  }, [ready, data.tasks, data.settings.locationReminders, data.settings.backgroundLocation, data.categories, data.settings.onboardingDone]);

  const dark =
    data.settings.theme === 'dark' ||
    (data.settings.theme === 'system' && system === 'dark');

  const value = useMemo<Ctx>(
    () => ({
      data,
      ready,
      dark,
      addTask: (t) => {
        const task: Task = {
          ...t,
          id: generateId(),
          createdAt: new Date().toISOString(),
          completed: false,
        };
        setData((d) => ({ ...d, tasks: [task, ...d.tasks] }));
        if (Platform.OS !== 'web') scheduleTaskNotification(task);
      },
      toggleTask: (id) =>
        setData((d) => {
          const source = d.tasks.find((x) => x.id === id);
          if (!source) return d;
          const completing = !source.completed;
          let tasks = d.tasks.map((x) =>
            x.id === id
              ? {
                  ...x,
                  completed: completing,
                  completedAt: completing ? new Date().toISOString() : undefined,
                }
              : x,
          );
          if (completing) {
            const next = nextRepeatDate(source.date, source.repeat);
            if (next) {
              const clone: Task = {
                ...source,
                id: generateId(),
                date: next,
                completed: false,
                completedAt: undefined,
              };
              tasks = [clone, ...tasks];
              if (Platform.OS !== 'web') scheduleTaskNotification(clone);
            }
          }
          return { ...d, tasks };
        }),
      deleteTask: (id) =>
        setData((d) => ({ ...d, tasks: d.tasks.filter((x) => x.id !== id) })),
      addCategory: (c) =>
        setData((d) => ({ ...d, categories: [...d.categories, c] })),
      setShoppingLists: (shoppingLists) => setData((d) => ({ ...d, shoppingLists })),
      addShoppingList: (name) =>
        setData((d) => ({
          ...d,
          shoppingLists: [
            ...d.shoppingLists,
            { id: generateId(), name, icon: 'bag', color: '#6366F1', items: [] },
          ],
        })),
      deleteShoppingList: (id) =>
        setData((d) => ({
          ...d,
          shoppingLists: d.shoppingLists.filter((l) => l.id !== id),
        })),
      addRoutine: (title, intervalDays, categoryId) =>
        setData((d) => ({
          ...d,
          routines: [
            ...d.routines,
            {
              id: generateId(),
              title,
              intervalDays,
              categoryId,
              nextDate: today(),
              note: '',
              history: [],
            },
          ],
        })),
      deleteRoutine: (id) =>
        setData((d) => ({ ...d, routines: d.routines.filter((r) => r.id !== id) })),
      completeRoutine: (id) =>
        setData((d) => ({
          ...d,
          routines: d.routines.map((r: Routine) =>
            r.id === id
              ? {
                  ...r,
                  lastDate: today(),
                  nextDate: addDays(today(), r.intervalDays),
                  history: [
                    { id: generateId(), completedAt: new Date().toISOString() },
                    ...r.history,
                  ],
                }
              : r,
          ),
        })),
      updateSettings: (s) =>
        setData((d) => ({ ...d, settings: { ...d.settings, ...s } })),
      resetData: () => setData(seedData()),
      reloadSamples: () =>
        setData((d) => ({ ...seedData(), settings: { ...d.settings, onboardingDone: true } })),
    }),
    [data, ready, dark],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useApp = () => useContext(Context);
