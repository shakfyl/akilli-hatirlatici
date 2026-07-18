export type Priority = 'dusuk' | 'normal' | 'yuksek';

export type RepeatType =
  | 'tek'
  | 'gunluk'
  | 'hafta_ici'
  | 'haftalik'
  | 'aylik'
  | 'yillik'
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
  address?: string;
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
  /** 'saat' = time-based push, 'konum' = geofence-only (no scheduled push) */
  reminderMode?: 'saat' | 'konum';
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
  lessonDurationMinutes?: number;
  teacherName?: string;
  locationReminder?: LocationReminder;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  custom?: boolean;
  /** Fixed geofence location for this category (set once by the user). */
  locationReminder?: LocationReminder;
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

// ─── Payments ──────────────────────────────────────────────────────────────

export type PaymentCategory =
  | 'fatura'
  | 'abonelik'
  | 'kira'
  | 'taksit'
  | 'okul'
  | 'alisveris'
  | 'saglik'
  | 'diger';

export const PAYMENT_CATEGORY_LABELS: Record<PaymentCategory, string> = {
  fatura: 'Fatura',
  abonelik: 'Abonelik',
  kira: 'Kira',
  taksit: 'Taksit',
  okul: 'Okul',
  alisveris: 'Alışveriş',
  saglik: 'Sağlık',
  diger: 'Diğer',
};

export const PAYMENT_CATEGORY_ICONS: Record<PaymentCategory, string> = {
  fatura: 'flash',
  abonelik: 'repeat',
  kira: 'home',
  taksit: 'card',
  okul: 'school',
  alisveris: 'cart',
  saglik: 'heart',
  diger: 'ellipsis-horizontal',
};

export interface Payment {
  id: string;
  title: string;
  category: PaymentCategory;
  /** TRY amount; store with Math.round(x * 100) / 100 to avoid float drift */
  amount: number;
  dueDate: string; // yyyy-mm-dd
  dueTime: string; // HH:mm
  description: string;
  repeat: RepeatRule;
  paid: boolean;
  paidAt?: string; // ISO datetime
  notification: boolean;
  createdAt: string;
}

// ─── Study Sessions & Timer ────────────────────────────────────────────────

export interface StudySession {
  id: string;
  /** id of a Task with kind='private_lesson', or undefined for freeform */
  lessonTaskId?: string;
  subject: string;
  description: string;
  date: string; // yyyy-mm-dd
  startedAt: string; // ISO datetime
  endedAt: string; // ISO datetime
  /** Net study time excluding pauses, in milliseconds */
  durationMs: number;
  /** Total paused time in ms */
  pausedMs: number;
  createdAt: string;
}

export interface ActiveTimer {
  startedAt: string; // ISO datetime
  /** Set when currently paused */
  pausedAt?: string; // ISO datetime
  /** Accumulated paused duration before current pause, in ms */
  totalPausedMs: number;
  lessonTaskId?: string;
  subject: string;
  description: string;
}

// ─── Settings & Root ──────────────────────────────────────────────────────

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
  payments: Payment[];
  studySessions: StudySession[];
  activeTimer?: ActiveTimer;
}
