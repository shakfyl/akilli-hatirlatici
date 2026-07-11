import React, { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/contexts/AppContext';
import { useColors } from '@/hooks/useColors';
import { EmptyState, PageHeader, SectionTitle } from '@/components/ui';
import { TaskCard } from '@/components/TaskCard';
import { today, weekdayShort } from '@/utils/date';

export default function CalendarScreen() {
  const { data } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const now = new Date();
  const [selected, setSelected] = useState(today());

  const days = useMemo(() => {
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const count = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const offset = (first.getDay() + 6) % 7;
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  }, []);

  const iso = (n: number) =>
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;

  const selectedTasks = data.tasks.filter((t) => t.date === selected);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 190 : 150, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader
          title="Takvim"
          subtitle={new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' }).format(now)}
        />
        <View style={styles.week}>
          {weekdayShort.map((x) => (
            <Text key={x} style={[styles.weekText, { color: colors.mutedForeground }]}>
              {x}
            </Text>
          ))}
        </View>
        <View style={styles.grid}>
          {days.map((n, i) =>
            !n ? (
              <View style={styles.day} key={i} />
            ) : (
              <Pressable
                key={i}
                onPress={() => setSelected(iso(n))}
                style={[styles.day, selected === iso(n) && { backgroundColor: colors.primary, borderRadius: 14 }]}
              >
                <Text
                  style={[
                    styles.num,
                    { color: selected === iso(n) ? colors.primaryForeground : colors.foreground },
                  ]}
                >
                  {n}
                </Text>
                <View style={styles.dots}>
                  {data.tasks
                    .filter((t) => t.date === iso(n))
                    .slice(0, 3)
                    .map((t, j) => (
                      <View
                        key={j}
                        style={[
                          styles.dot,
                          {
                            backgroundColor:
                              data.categories.find((c) => c.id === t.categoryId)?.color || colors.primary,
                          },
                        ]}
                      />
                    ))}
                </View>
              </Pressable>
            ),
          )}
        </View>
        <SectionTitle
          title="Seçili gün"
          subtitle={new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' }).format(
            new Date(selected + 'T12:00:00'),
          )}
        />
        {selectedTasks.length ? (
          selectedTasks.map((t) => <TaskCard task={t} key={t.id} />)
        ) : (
          <EmptyState
            icon="calendar-outline"
            title="Planlanmış iş yok"
            text="Bu gün için görev veya bakım bulunmuyor."
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', marginHorizontal: 18 },
  weekText: { width: '14.28%', textAlign: 'center', fontSize: 12, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: 18 },
  day: { width: '14.28%', height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  num: { fontWeight: '600' },
  dots: { flexDirection: 'row', height: 6, marginTop: 3 },
  dot: { width: 4, height: 4, borderRadius: 2, marginHorizontal: 1 },
});
