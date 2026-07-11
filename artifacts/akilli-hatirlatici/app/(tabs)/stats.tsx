import React, { useMemo } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { useColors } from '@/hooks/useColors';
import { Card, PageHeader } from '@/components/ui';
import { isThisWeek, today, weekdayShort } from '@/utils/date';

const money = (v: number) =>
  new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(v);

export default function StatsScreen() {
  const { data } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const stats = useMemo(() => {
    const completed = data.tasks.filter((t) => t.completed);
    const now0 = today();
    const todayDone = completed.filter((t) => t.completedAt?.slice(0, 10) === now0).length;
    const week = completed.filter((t) => isThisWeek(t.completedAt)).length;
    const pct = data.tasks.length ? Math.round((completed.length / data.tasks.length) * 100) : 0;
    const lessons = completed.filter((t) => t.kind === 'private_lesson' && t.completedAt);
    const now = new Date();
    const expense = (scope: 'today' | 'month' | 'year' | 'all') =>
      lessons
        .filter((t) => {
          const d = new Date(t.completedAt as string);
          if (scope === 'today') return t.completedAt?.slice(0, 10) === now0;
          if (scope === 'month') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
          if (scope === 'year') return d.getFullYear() === now.getFullYear();
          return true;
        })
        .reduce((sum, t) => sum + (t.lessonFee || 0), 0);
    const counts = data.tasks.reduce<Record<string, number>>((a, t) => {
      a[t.categoryId] = (a[t.categoryId] || 0) + 1;
      return a;
    }, {});
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];

    const days: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      days.push(completed.filter((t) => t.completedAt?.slice(0, 10) === iso).length);
    }

    return { todayDone, week, pct, expense, top, days };
  }, [data]);

  const maxBar = Math.max(1, ...stats.days);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 190 : 150, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader title="İstatistikler" subtitle="İlerlemeni ve harcamalarını takip et" />

        <Text style={[styles.section, { color: colors.foreground }]}>Özel ders harcamaları</Text>
        <View style={styles.grid}>
          {(
            [
              ['Bugün', money(stats.expense('today'))],
              ['Bu ay', money(stats.expense('month'))],
              ['Bu yıl', money(stats.expense('year'))],
              ['Toplam', money(stats.expense('all'))],
            ] as const
          ).map(([l, v]) => (
            <Card key={l} style={styles.stat}>
              <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>{l}</Text>
              <Text style={{ fontSize: 19, fontWeight: '800', color: colors.foreground, marginTop: 6 }}>{v}</Text>
            </Card>
          ))}
        </View>

        <Text style={[styles.section, { color: colors.foreground }]}>Görev performansı</Text>
        <View style={styles.grid}>
          {(
            [
              ['Bugün', String(stats.todayDone)],
              ['Bu hafta', String(stats.week)],
              ['Tamamlama', `${stats.pct}%`],
              ['Toplam görev', String(data.tasks.length)],
            ] as const
          ).map(([l, v]) => (
            <Card key={l} style={styles.stat}>
              <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>{l}</Text>
              <Text style={{ fontSize: 24, fontWeight: '800', color: colors.foreground, marginTop: 6 }}>{v}</Text>
            </Card>
          ))}
        </View>

        <Card style={styles.chart}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.foreground }}>Günlük tamamlanan görevler</Text>
          <View style={styles.bars}>
            {stats.days.map((n, i) => (
              <View key={i} style={{ alignItems: 'center', flex: 1 }}>
                <View
                  style={[
                    styles.bar,
                    { height: Math.max(4, (n / maxBar) * 100), backgroundColor: colors.primary },
                  ]}
                />
                <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 8 }}>
                  {weekdayShort[(new Date().getDay() + 6 - (6 - i)) % 7]}
                </Text>
              </View>
            ))}
          </View>
        </Card>

        <Card style={styles.chart}>
          <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>En çok kullanılan kategori</Text>
          <Text style={{ fontSize: 22, fontWeight: '800', color: colors.foreground, marginTop: 6 }}>
            {data.categories.find((c) => c.id === stats.top)?.name || 'Henüz yok'}
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 18, fontWeight: '800', marginHorizontal: 20, marginTop: 8, marginBottom: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14 },
  stat: { width: '46%', margin: '2%' },
  chart: { marginHorizontal: 14, marginTop: 10 },
  bars: { height: 120, flexDirection: 'row', alignItems: 'flex-end', marginTop: 20 },
  bar: { width: 16, borderRadius: 6 },
});
