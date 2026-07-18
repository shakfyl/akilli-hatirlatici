export type Priority = 'dusuk' | 'normal' | 'yuksek';

export type RepeatType =
  | 'tek'
  | 'gunluk'
  | 'hafta_ici'
  | 'haftalik'
  | 'aylik'
  | 'belirli_gunler'
  | 'aralik';

export interface RepeatRule {
  type: RepeatType;
  days?: number[];
  interval?: number;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export type TaskKind = 'standard' | 'private_lesson';

export interface LocationReminder {
  latitude: number;
  longitude: number;
  radius: number; // metres, 50–1000
  address?: string; // human-readable label
}

export interface Task {
  id: string;
  title: string;
  description: string;
  date: string; // ISO yyyy-mm-dd
  time: string; // HH:mm
  categoryId: string;
  priority: Priority;
  notification: boolean;
  repeat: RepeatRule;
  subtasks: Subtask[];
  note: string;
  color: string;
  icon: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  kind: TaskKind;
  lessonFee?: number;
  locationReminder?: LocationReminder;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  custom?: boolean;
}

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: string;
  completed: boolean;
}

export interface ShoppingList {
  id: string;
  name: string;
  icon: string;
  color: string;
  items: ShoppingItem[];
}

export interface RoutineHistoryEntry {
  id: string;
  completedAt: string;
}

export interface Routine {
  id: string;
  title: string;
  lastDate?: string;
  nextDate: string;
  intervalDays: number;
  categoryId: string;
  note: string;
  history: RoutineHistoryEntry[];
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  notifications: boolean;
  snoozeMinutes: number;
  weekStartsMonday: boolean;
  showCompleted: boolean;
  onboardingDone: boolean;
  locationReminders: boolean;
  defaultRadius: number;
  backgroundLocation: boolean;
}

export interface AppData {
  tasks: Task[];
  categories: Category[];
  shoppingLists: ShoppingList[];
  routines: Routine[];
  settings: AppSettings;
}
