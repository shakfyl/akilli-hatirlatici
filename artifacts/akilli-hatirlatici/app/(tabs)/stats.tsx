import React, { useMemo } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { useColors } from '@/hooks/useColors';
import { Card, PageHeader } from '@/components/ui';
import { isThisWeek, today, weekdayShort } from '@/utils/date';
import { formatDuration } from '@/utils/time';

const money = (v: number) =>
  new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(v);

function StatGrid({
  items,
}: {
  items: [string, string][];
}) {
  const colors = useColors();
  return (
    <View style={styles.grid}>
      {items.map(([l, v]) => (
        <Card key={l} style={styles.stat}>
          <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{l}</Text>
          <Text
            style={{ fontSize: 17, fontWeight: '800', color: colors.foreground, marginTop: 5 }}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {v}
          </Text>
        </Card>
      ))}
    </View>
  );
}

export default function StatsScreen() {
  const { data } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const now0 = today();
  const now = new Date();

  const stats = useMemo(() => {
    // ── Tasks ──────────────────────────────────────────────────────────────
    const completed = data.tasks.filter((t) => t.completed);
    const todayDone = completed.filter((t) => t.completedAt?.slice(0, 10) === now0).length;
    const weekDone = completed.filter((t) => isThisWeek(t.completedAt)).length;
    const pct = data.tasks.length
      ? Math.round((completed.length / data.tasks.length) * 100)
      : 0;

    const days7: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      days7.push(completed.filter((t) => t.completedAt?.slice(0, 10) === iso).length);
    }

    const catCounts = data.tasks.reduce<Record<string, number>>((a, t) => {
      a[t.categoryId] = (a[t.categoryId] || 0) + 1;
      return a;
    }, {});
    const topCat = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0];

    // ── Private lessons ─────────────────────────────────────────────────────
    const lessons = completed.filter((t) => t.kind === 'private_lesson');

    const lessonCount = (scope: 'today' | 'week' | 'month' | 'year' | 'all') =>
      lessons.filter((t) => {
        if (!t.completedAt) return false;
        const d = new Date(t.completedAt);
        if (scope === 'today') return t.completedAt.slice(0, 10) === now0;
        if (scope === 'week') return isThisWeek(t.completedAt);
        if (scope === 'month')
          return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
        if (scope === 'year') return d.getFullYear() === now.getFullYear();
        return true;
      }).length;

    const lessonExpense = (scope: 'today' | 'month' | 'year' | 'all') =>
      lessons
        .filter((t) => {
          if (!t.completedAt) return false;
          const d = new Date(t.completedAt);
          if (scope === 'today') return t.completedAt.slice(0, 10) === now0;
          if (scope === 'month')
            return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
          if (scope === 'year') return d.getFullYear() === now.getFullYear();
          return true;
        })
        .reduce((sum, t) => sum + (t.lessonFee || 0), 0);

    const avgFee =
      lessons.length > 0
        ? Math.round(lessons.reduce((s, t) => s + (t.lessonFee || 0), 0) / lessons.length)
        : 0;

    // Per-teacher breakdown
    const byTeacher: Record<string, { count: number; expense: number }> = {};
    for (const t of lessons) {
      const key = t.teacherName?.trim() || t.title;
      if (!byTeacher[key]) byTeacher[key] = { count: 0, expense: 0 };
      byTeacher[key].count += 1;
      byTeacher[key].expense += t.lessonFee || 0;
    }
    const teacherRows = Object.entries(byTeacher).sort((a, b) => b[1].count - a[1].count);

    // ── Payments ────────────────────────────────────────────────────────────
    const paidPayments = data.payments.filter((p) => p.paid && p.paidAt);

    const paymentSum = (scope: 'today' | 'month' | 'year' | 'all') =>
      Math.round(
        paidPayments
          .filter((p) => {
            const d = new Date(p.paidAt as string);
            if (scope === 'today') return p.paidAt?.slice(0, 10) === now0;
            if (scope === 'month')
              return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
            if (scope === 'year') return d.getFullYear() === now.getFullYear();
            return true;
          })
          .reduce((s, p) => s + p.amount, 0) * 100,
      ) / 100;

    // ── Study sessions ──────────────────────────────────────────────────────
    const sessions = data.studySessions;

    const studyMs = (scope: 'today' | 'week' | 'month' | 'year' | 'all') =>
      sessions
        .filter((s) => {
          const d = new Date(s.startedAt);
          if (scope === 'today') return s.date === now0;
          if (scope === 'week') return isThisWeek(s.startedAt);
          if (scope === 'month')
            return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
          if (scope === 'year') return d.getFullYear() === now.getFullYear();
          return true;
        })
        .reduce((s, x) => s + x.durationMs, 0);

    const totalStudyMs = studyMs('all');
    const avgDailyMs =
      sessions.length > 0
        ? totalStudyMs /
          ((() => {
            const dates = new Set(sessions.map((s) => s.date));
            return Math.max(1, dates.size);
          })())
        : 0;

    // 7-day study bar chart (hours, rounded)
    const studyDays: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const ms = sessions.filter((s) => s.date === iso).reduce((a, s) => a + s.durationMs, 0);
      studyDays.push(ms);
    }

    // Most studied subject
    const bySub: Record<string, number> = {};
    for (const s of sessions) {
      bySub[s.subject] = (bySub[s.subject] || 0) + s.durationMs;
    }
    const topSubject = Object.entries(bySub).sort((a, b) => b[1] - a[1])[0]?.[0];
    const longestSession = sessions.reduce(
      (max, s) => (s.durationMs > max ? s.durationMs : max),
      0,
    );

    // ── Combined ────────────────────────────────────────────────────────────
    const combined = (scope: 'month' | 'year' | 'all') =>
      lessonExpense(scope === 'month' ? 'month' : scope === 'year' ? 'year' : 'all') +
      paymentSum(scope === 'month' ? 'month' : scope === 'year' ? 'year' : 'all');

    return {
      // tasks
      todayDone, weekDone, pct, days7, topCat,
      // lessons
      lessonCount, lessonExpense, avgFee, teacherRows, totalLessons: lessons.length,
      // payments
      paymentSum,
      // study
      studyMs, avgDailyMs, studyDays, topSubject, longestSession, totalSessions: sessions.length,
      // combined
      combined,
    };
  }, [data, now0]);

  const maxTaskBar = Math.max(1, ...stats.days7);
  const maxStudyBar = Math.max(1, ...stats.studyDays);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 12 }}>
      <ScrollView
        contentContainerStyle={{
          paddingBottom: Platform.OS === 'web' ? 190 : 150,
          paddingTop: 8,
        }}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader title="İstatistikler" subtitle="İlerlemeni ve harcamalarını takip et" />

        {/* ── Genel Özet ──────────────────────────────────────────────────── */}
        <Text style={[styles.section, { color: colors.foreground }]}>Genel özet</Text>
        <StatGrid
          items={[
            ['Ders harcaması', money(stats.lessonExpense('all'))],
            ['Ödemeler', money(stats.paymentSum('all'))],
            ['Genel toplam', money(stats.combined('all'))],
            ['Çalışma süresi', formatDuration(stats.studyMs('all'))],
          ]}
        />

        {/* ── Özel Dersler ────────────────────────────────────────────────── */}
        <Text style={[styles.section, { color: colors.foreground }]}>Özel dersler</Text>
        <StatGrid
          items={[
            ['Bugün', String(stats.lessonCount('today'))],
            ['Bu hafta', String(stats.lessonCount('week'))],
            ['Bu ay', String(stats.lessonCount('month'))],
            ['Toplam', String(stats.totalLessons)],
          ]}
        />
        <StatGrid
          items={[
            ['Bugün harcama', money(stats.lessonExpense('today'))],
            ['Bu ay harcama', money(stats.lessonExpense('month'))],
            ['Bu yıl harcama', money(stats.lessonExpense('year'))],
            ['Ders başı ort.', money(stats.avgFee)],
          ]}
        />

        {stats.teacherRows.length > 0 && (
          <Card style={styles.chart}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: colors.foreground, marginBottom: 12 }}>
              Öğretmene göre
            </Text>
            {stats.teacherRows.map(([name, info]) => (
              <View key={name} style={[styles.tableRow, { borderTopColor: colors.border }]}>
                <Text style={{ color: colors.foreground, flex: 1 }} numberOfLines={1}>
                  {name}
                </Text>
                <Text style={{ color: colors.mutedForeground, marginRight: 12 }}>
                  {info.count} ders
                </Text>
                <Text style={{ color: colors.foreground, fontWeight: '700' }}>
                  {money(info.expense)}
                </Text>
              </View>
            ))}
          </Card>
        )}

        {/* ── Ödemeler ────────────────────────────────────────────────────── */}
        <Text style={[styles.section, { color: colors.foreground }]}>Diğer ödemeler</Text>
        <StatGrid
          items={[
            ['Bugün', money(stats.paymentSum('today'))],
            ['Bu ay', money(stats.paymentSum('month'))],
            ['Bu yıl', money(stats.paymentSum('year'))],
            ['Toplam', money(stats.paymentSum('all'))],
          ]}
        />

        {/* ── Çalışma süresi ──────────────────────────────────────────────── */}
        <Text style={[styles.section, { color: colors.foreground }]}>Çalışma süresi</Text>
        <StatGrid
          items={[
            ['Bugün', formatDuration(stats.studyMs('today'))],
            ['Bu hafta', formatDuration(stats.studyMs('week'))],
            ['Bu ay', formatDuration(stats.studyMs('month'))],
            ['Toplam oturum', String(stats.totalSessions)],
          ]}
        />
        <StatGrid
          items={[
            ['Günlük ort.', formatDuration(stats.avgDailyMs)],
            ['En uzun oturum', formatDuration(stats.longestSession)],
            ['En çok', stats.topSubject || '—'],
            ['Bu yıl', formatDuration(stats.studyMs('year'))],
          ]}
        />

        {/* 7-day study chart */}
        <Card style={styles.chart}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.foreground }}>
            Son 7 günlük çalışma
          </Text>
          <View style={styles.bars}>
            {stats.studyDays.map((ms, i) => (
              <View key={i} style={{ alignItems: 'center', flex: 1 }}>
                <Text style={{ color: colors.mutedForeground, fontSize: 10, marginBottom: 4 }}>
                  {ms > 0
                    ? ms < 60_000
                      ? `${Math.floor(ms / 1000)}s`
                      : `${Math.floor(ms / 60_000)}d`
                    : ''}
                </Text>
                <View
                  style={[
                    styles.bar,
                    {
                      height: Math.max(4, (ms / maxStudyBar) * 90),
                      backgroundColor: '#6366F1',
                    },
                  ]}
                />
                <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 8 }}>
                  {weekdayShort[(new Date().getDay() + 6 - (6 - i)) % 7]}
                </Text>
              </View>
            ))}
          </View>
        </Card>

        {/* ── Görev Performansı ────────────────────────────────────────────── */}
        <Text style={[styles.section, { color: colors.foreground }]}>Görev performansı</Text>
        <StatGrid
          items={[
            ['Bugün', String(stats.todayDone)],
            ['Bu hafta', String(stats.weekDone)],
            ['Tamamlama', `${stats.pct}%`],
            ['Toplam görev', String(data.tasks.length)],
          ]}
        />

        {/* 7-day task chart */}
        <Card style={styles.chart}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.foreground }}>
            Günlük tamamlanan görevler
          </Text>
          <View style={styles.bars}>
            {stats.days7.map((n, i) => (
              <View key={i} style={{ alignItems: 'center', flex: 1 }}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: Math.max(4, (n / maxTaskBar) * 100),
                      backgroundColor: colors.primary,
                    },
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
          <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
            En çok kullanılan kategori
          </Text>
          <Text
            style={{ fontSize: 22, fontWeight: '800', color: colors.foreground, marginTop: 6 }}
          >
            {data.categories.find((c) => c.id === stats.topCat)?.name || 'Henüz yok'}
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    fontSize: 18,
    fontWeight: '800',
    marginHorizontal: 20,
    marginTop: 18,
    marginBottom: 4,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14 },
  stat: { width: '46%', margin: '2%' },
  chart: { marginHorizontal: 14, marginTop: 10 },
  bars: { height: 120, flexDirection: 'row', alignItems: 'flex-end', marginTop: 20 },
  bar: { width: 16, borderRadius: 6 },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
