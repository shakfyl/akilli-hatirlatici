import { AppData, Category, Task } from '@/types/app';
import { addDays, today } from '@/utils/date';

export const categories: Category[] = [
  ['gunluk', 'Günlük', 'sunny', '#6366F1'],
  ['okul', 'Okul', 'school', '#3B82F6'],
  ['saglik', 'Sağlık', 'heart', '#EF4444'],
  ['alisveris', 'Alışveriş', 'cart', '#10B981'],
  ['ev', 'Ev', 'home', '#F59E0B'],
  ['bitkiler', 'Bitkiler', 'leaf', '#22C55E'],
  ['hayvan', 'Evcil hayvan', 'paw', '#A855F7'],
  ['odemeler', 'Ödemeler', 'card', '#64748B'],
  ['kisisel', 'Kişisel', 'person', '#EC4899'],
  ['diger', 'Diğer', 'ellipsis-horizontal', '#94A3B8'],
].map(([id, name, icon, color]) => ({ id, name, icon, color }));

const task = (
  id: string,
  title: string,
  time: string,
  categoryId: string,
  repeat: Task['repeat'] = { type: 'tek' },
  date = today(),
): Task => ({
  id,
  title,
  time,
  categoryId,
  repeat,
  date,
  description: '',
  priority: 'normal',
  notification: true,
  subtasks: [],
  note: '',
  color: '#6366F1',
  icon: 'checkmark',
  completed: false,
  createdAt: new Date().toISOString(),
  kind: 'standard',
});

export const seedData = (): AppData => ({
  categories,
  tasks: [
    task('t1', 'Vitamin iç', '08:00', 'saglik', { type: 'gunluk' }),
    task('t2', 'Matematik çalış', '16:30', 'okul'),
    task('t3', 'Kuşların suyunu değiştir', '19:00', 'hayvan', {
      type: 'gunluk',
    }),
    task(
      't4',
      'Bonsaiyi sula',
      '10:00',
      'bitkiler',
      { type: 'aralik', interval: 3 },
      addDays(today(), 1),
    ),
    task(
      't5',
      'Çarşafları değiştir',
      '11:00',
      'ev',
      { type: 'belirli_gunler', days: [0] },
      addDays(today(), 2),
    ),
    task(
      't6',
      'Abonelik ödemelerini kontrol et',
      '09:00',
      'odemeler',
      { type: 'aylik' },
      today(),
    ),
  ],
  shoppingLists: [
    {
      id: 'l1',
      name: 'Market',
      icon: 'basket',
      color: '#10B981',
      items: ['Süt', 'Yumurta', 'Maden suyu', 'Meyve', 'Kedi kumu'].map(
        (name, i) => ({
          id: `i${i}`,
          name,
          quantity: '1',
          completed: false,
        }),
      ),
    },
    ...['Eczane', 'Pet Shop', 'Teknoloji', 'Ev ihtiyaçları'].map(
      (name, i) => ({
        id: `l${i + 2}`,
        name,
        icon: 'bag',
        color: '#6366F1',
        items: [],
      }),
    ),
  ],
  routines: (
    [
      ['r1', 'Vitamin iç', 1, 'saglik'],
      ['r2', 'Kuşların suyunu değiştir', 1, 'hayvan'],
      ['r3', 'Kedi kumunu temizle', 2, 'hayvan'],
      ['r4', 'Bonsaiyi sula', 3, 'bitkiler'],
      ['r5', 'Çarşafları değiştir', 7, 'ev'],
      ['r6', 'Bilgisayar masasını temizle', 7, 'ev'],
    ] as [string, string, number, string][]
  ).map(([id, title, intervalDays, categoryId]) => ({
    id,
    title,
    intervalDays,
    categoryId,
    nextDate: today(),
    note: '',
    history: [],
  })),
  settings: {
    theme: 'system',
    notifications: true,
    snoozeMinutes: 10,
    weekStartsMonday: true,
    showCompleted: true,
    onboardingDone: false,
    locationReminders: false,
    defaultRadius: 100,
    backgroundLocation: false,
  },
  payments: [],
  studySessions: [],
  activeTimer: undefined,
});
