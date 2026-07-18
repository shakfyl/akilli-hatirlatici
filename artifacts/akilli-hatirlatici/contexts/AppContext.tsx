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
import {
  configureNotifications,
  schedulePaymentNotification,
  scheduleTaskNotification,
} from '@/services/notifications';
import { syncGeofencing } from '@/services/geofencing';
import {
  ActiveTimer,
  AppData,
  AppSettings,
  Category,
  Payment,
  Routine,
  ShoppingList,
  StudySession,
  Task,
} from '@/types/app';
import { addDays, nextRepeatDate, today } from '@/utils/date';
import { generateId } from '@/utils/id';

const STORAGE_KEY = 'akilli-hatirlatici-v1';

type Ctx = {
  data: AppData;
  ready: boolean;
  dark: boolean;
  // Tasks
  addTask: (t: Omit<Task, 'id' | 'createdAt' | 'completed'>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  // Categories
  addCategory: (c: Category) => void;
  updateCategory: (id: string, partial: Partial<Category>) => void;
  // Shopping lists
  setShoppingLists: (v: ShoppingList[]) => void;
  addShoppingList: (name: string) => void;
  deleteShoppingList: (id: string) => void;
  // Routines
  addRoutine: (title: string, intervalDays: number, categoryId: string) => void;
  deleteRoutine: (id: string) => void;
  completeRoutine: (id: string) => void;
  // Payments
  addPayment: (p: Omit<Payment, 'id' | 'createdAt' | 'paid'>) => void;
  togglePayment: (id: string) => void;
  deletePayment: (id: string) => void;
  // Study sessions
  addStudySession: (s: Omit<StudySession, 'id' | 'createdAt'>) => void;
  updateStudySession: (id: string, s: Partial<StudySession>) => void;
  deleteStudySession: (id: string) => void;
  // Active timer
  setActiveTimer: (t: ActiveTimer | undefined) => void;
  // Settings
  updateSettings: (s: Partial<AppSettings>) => void;
  resetData: () => void;
  reloadSamples: () => void;
};

const Context = createContext<Ctx>({} as Ctx);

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

/** Ensure new top-level AppData fields exist when loading old persisted data. */
function applyDataDefaults(d: Partial<AppData>): AppData {
  const seed = seedData();
  return {
    tasks: d.tasks ?? seed.tasks,
    categories: d.categories ?? seed.categories,
    shoppingLists: d.shoppingLists ?? seed.shoppingLists,
    routines: d.routines ?? seed.routines,
    settings: applySettingsDefaults(d.settings ?? {}),
    payments: d.payments ?? [],
    studySessions: d.studySessions ?? [],
    activeTimer: d.activeTimer,
  };
}

function nextPaymentDueDate(dueDate: string, repeat: Payment['repeat']): string | null {
  // Reuse the same logic as task repeats.
  return nextRepeatDate(dueDate, repeat);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [data, setData] = useState<AppData>(seedData);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AppData>;
          setData(applyDataDefaults(parsed));
        }
      } catch {
        // Corrupt storage falls back to seed data.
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

  useEffect(() => {
    if (ready && data.settings.onboardingDone && data.settings.notifications) {
      configureNotifications();
    }
  }, [ready, data.settings.onboardingDone, data.settings.notifications]);

  // Only call location APIs when the feature is enabled — avoids NSLocation
  // permission errors on startup in Expo Go / before the user grants permission.
  useEffect(() => {
    if (
      !ready ||
      !data.settings.onboardingDone ||
      !data.settings.locationReminders ||
      Platform.OS === 'web'
    )
      return;
    syncGeofencing(data.tasks, data.settings, data.categories).catch(() => {});
  }, [
    ready,
    data.tasks,
    data.settings.locationReminders,
    data.settings.backgroundLocation,
    data.categories,
    data.settings.onboardingDone,
  ]);

  const dark =
    data.settings.theme === 'dark' ||
    (data.settings.theme === 'system' && system === 'dark');

  const value = useMemo<Ctx>(
    () => ({
      data,
      ready,
      dark,

      // ── Tasks ──────────────────────────────────────────────────────────
      addTask: (t) => {
        const task: Task = {
          ...t,
          id: generateId(),
          createdAt: new Date().toISOString(),
          completed: false,
        };
        setData((d) => ({ ...d, tasks: [task, ...d.tasks] }));
        if (Platform.OS !== 'web' && task.reminderMode !== 'konum')
          scheduleTaskNotification(task);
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
              if (Platform.OS !== 'web' && clone.reminderMode !== 'konum')
                scheduleTaskNotification(clone);
            }
          }
          return { ...d, tasks };
        }),

      deleteTask: (id) =>
        setData((d) => ({ ...d, tasks: d.tasks.filter((x) => x.id !== id) })),

      // ── Categories ─────────────────────────────────────────────────────
      addCategory: (c) =>
        setData((d) => ({ ...d, categories: [...d.categories, c] })),

      updateCategory: (id, partial) =>
        setData((d) => ({
          ...d,
          categories: d.categories.map((c) => (c.id === id ? { ...c, ...partial } : c)),
        })),

      // ── Shopping lists ─────────────────────────────────────────────────
      setShoppingLists: (shoppingLists) =>
        setData((d) => ({ ...d, shoppingLists })),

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

      // ── Routines ───────────────────────────────────────────────────────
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

      // ── Payments ───────────────────────────────────────────────────────
      addPayment: (p) => {
        const payment: Payment = {
          ...p,
          id: generateId(),
          createdAt: new Date().toISOString(),
          paid: false,
          // Normalise amount to 2 decimal places.
          amount: Math.round(p.amount * 100) / 100,
        };
        setData((d) => ({ ...d, payments: [payment, ...d.payments] }));
        if (Platform.OS !== 'web') schedulePaymentNotification(payment);
      },

      togglePayment: (id) =>
        setData((d) => {
          const source = d.payments.find((x) => x.id === id);
          if (!source) return d;
          const paying = !source.paid;
          let payments = d.payments.map((x) =>
            x.id === id
              ? {
                  ...x,
                  paid: paying,
                  paidAt: paying ? new Date().toISOString() : undefined,
                }
              : x,
          );
          // Create next occurrence for repeating payments when marking paid.
          if (paying) {
            const next = nextPaymentDueDate(source.dueDate, source.repeat);
            if (next) {
              const clone: Payment = {
                ...source,
                id: generateId(),
                dueDate: next,
                paid: false,
                paidAt: undefined,
                createdAt: new Date().toISOString(),
              };
              payments = [clone, ...payments];
              if (Platform.OS !== 'web') schedulePaymentNotification(clone);
            }
          }
          return { ...d, payments };
        }),

      deletePayment: (id) =>
        setData((d) => ({ ...d, payments: d.payments.filter((x) => x.id !== id) })),

      // ── Study sessions ─────────────────────────────────────────────────
      addStudySession: (s) => {
        const session: StudySession = {
          ...s,
          id: generateId(),
          createdAt: new Date().toISOString(),
        };
        setData((d) => ({
          ...d,
          studySessions: [session, ...d.studySessions],
        }));
      },

      updateStudySession: (id, s) =>
        setData((d) => ({
          ...d,
          studySessions: d.studySessions.map((x) =>
            x.id === id ? { ...x, ...s } : x,
          ),
        })),

      deleteStudySession: (id) =>
        setData((d) => ({
          ...d,
          studySessions: d.studySessions.filter((x) => x.id !== id),
        })),

      // ── Active timer ────────────────────────────────────────────────────
      setActiveTimer: (t) =>
        setData((d) => ({ ...d, activeTimer: t })),

      // ── Settings ────────────────────────────────────────────────────────
      updateSettings: (s) =>
        setData((d) => ({ ...d, settings: { ...d.settings, ...s } })),

      resetData: () => setData(seedData()),

      reloadSamples: () =>
        setData((d) => ({
          ...seedData(),
          settings: { ...d.settings, onboardingDone: true },
        })),
    }),
    [data, ready, dark],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useApp = () => useContext(Context);
