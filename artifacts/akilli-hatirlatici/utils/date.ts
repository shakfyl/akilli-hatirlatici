import { RepeatRule } from '@/types/app';

export const today = () => new Date().toISOString().slice(0, 10);

export const toISODate = (d: Date) => d.toISOString().slice(0, 10);

export const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toISODate(d);
};

export const formatDate = (date: string, long = true) =>
  new Intl.DateTimeFormat(
    'tr-TR',
    long
      ? { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' }
      : { day: 'numeric', month: 'short' },
  ).format(new Date(`${date}T12:00:00`));

export const formatTimestamp = (iso: string) =>
  new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));

export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar';
};

export const isThisWeek = (iso?: string) => {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return d >= start && d < end;
};

export const nextRepeatDate = (date: string, rule: RepeatRule) => {
  const d = new Date(`${date}T12:00:00`);
  if (rule.type === 'tek') return null;
  if (rule.type === 'gunluk') d.setDate(d.getDate() + 1);
  if (rule.type === 'haftalik') d.setDate(d.getDate() + 7);
  if (rule.type === 'aylik') d.setMonth(d.getMonth() + 1);
  if (rule.type === 'yillik') d.setFullYear(d.getFullYear() + 1);
  if (rule.type === 'aralik') d.setDate(d.getDate() + (rule.interval || 1));
  if (rule.type === 'hafta_ici') {
    do {
      d.setDate(d.getDate() + 1);
    } while ([0, 6].includes(d.getDay()));
  }
  if (rule.type === 'belirli_gunler') {
    const days = rule.days || [];
    if (!days.length) return null;
    do {
      d.setDate(d.getDate() + 1);
    } while (!days.includes(d.getDay()));
  }
  return toISODate(d);
};

export const repeatLabel = (r: RepeatRule) =>
  ({
    tek: 'Tek seferlik',
    gunluk: 'Her gün',
    hafta_ici: 'Hafta içi',
    haftalik: 'Her hafta',
    aylik: 'Her ay',
    yillik: 'Her yıl',
    belirli_gunler: 'Belirli günlerde',
    aralik: `Her ${r.interval || 1} günde bir`,
  })[r.type];

export const weekdayShort = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
