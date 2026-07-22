import React, { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '@/contexts/AppContext';
import { useColors } from '@/hooks/useColors';
import { ScrollLockProvider, useScrollLock } from '@/contexts/ScrollLockContext';
import { formatDate, greeting, today } from '@/utils/date';
import { EmptyState, PageHeader, Pill, SectionTitle } from '@/components/ui';
import { TaskCard } from '@/components/TaskCard';

const FILTERS = ['Bugün', 'Yaklaşanlar', 'Tümü'] as const;
type Filter = (typeof FILTERS)[number];

export default function HomeScreen() {
  return (
    <ScrollLockProvider>
      <HomeScreenInner />
    </ScrollLockProvider>
  );
}

function HomeScreenInner() {
  const { data } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { scrollEnabled } = useScrollLock();
  const [filter, setFilter] = useState<Filter>('Bugün');
  const now = today();

  const { visible, todayTasks, overdue, upcoming } = useMemo(() => {
    const shown = data.tasks.filter((t) => data.settings.showCompleted || !t.completed);
    const visible =
      filter === 'Tümü'
        ? shown
        : shown.filter((t) => (filter === 'Bugün' ? t.date === now : t.date > now));
    const todayTasks = data.tasks.filter((t) => t.date === now);
    const overdue = data.tasks.filter((t) => t.date < now && !t.completed);
    const upcoming = data.tasks.filter((t) => t.date > now && !t.completed).slice(0, 3);
    return { visible, todayTasks, overdue, upcoming };
  }, [data, filter, now]);

  const done = todayTasks.filter((t) => t.completed).length;
  const pct = todayTasks.length ? Math.round((done / todayTasks.length) * 100) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 12 }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 190 : 150, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
        scrollEnabled={scrollEnabled}
      >
        <PageHeader
          title={`${greeting()}`}
          subtitle={formatDate(now)}
          right={
            <Pressable onPress={() => router.push('/(tabs)/settings')} hitSlop={10}>
              <Ionicons name="notifications-outline" size={24} color={colors.foreground} />
            </Pressable>
          }
        />

        <View style={[styles.summary, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <View>
            <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>Bugünkü ilerleme</Text>
            <Text style={{ fontSize: 32, fontWeight: '800', color: colors.foreground, marginTop: 4 }}>
              {done}
              <Text style={{ fontSize: 17, fontWeight: '600', color: colors.mutedForeground }}>
                {' '}/ {todayTasks.length}
              </Text>
            </Text>
          </View>
          <View style={[styles.circle, { backgroundColor: colors.secondary }]}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: colors.primary }}>{pct}%</Text>
          </View>
          <View style={[styles.bar, { backgroundColor: colors.border }]}>
            <View style={[styles.fill, { width: `${pct}%`, backgroundColor: colors.primary }]} />
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {FILTERS.map((x) => (
            <Pill key={x} label={x} active={x === filter} onPress={() => setFilter(x)} />
          ))}
        </ScrollView>

        {overdue.length > 0 && (
          <>
            <SectionTitle title="Gecikmiş" subtitle={`${overdue.length} görev ilgini bekliyor`} />
            {overdue.slice(0, 2).map((t) => (
              <TaskCard key={t.id} task={t} />
            ))}
          </>
        )}

        <SectionTitle title={filter} subtitle={`${visible.length} görev`} />
        {visible.length ? (
          visible.map((t) => <TaskCard key={t.id} task={t} />)
        ) : (
          <EmptyState
            icon="checkmark-circle-outline"
            title="Her şey tamam"
            text="Bu görünümde bekleyen bir görev yok."
          />
        )}

        {upcoming.length > 0 && filter === 'Bugün' && (
          <>
            <SectionTitle title="Yaklaşan görevler" />
            {upcoming.map((t) => (
              <TaskCard key={t.id} task={t} />
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: {
    marginHorizontal: 20,
    marginTop: 8,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  circle: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 4 },
  fill: { height: 4 },
  filters: { paddingHorizontal: 20, paddingVertical: 18 },
});
