import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { useColors } from '@/hooks/useColors';
import { Card, EmptyState, PageHeader } from '@/components/ui';
import { computeElapsedMs, formatDuration, formatTimerDisplay } from '@/utils/time';
import { today } from '@/utils/date';

export default function TimerScreen() {
  const { data, setActiveTimer, addStudySession, deleteStudySession } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  // Local setup form state (only used before timer starts)
  const [lessonTaskId, setLessonTaskId] = useState<string | undefined>(undefined);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  const timer = data.activeTimer;

  // displayMs is always current — driven directly by setInterval so the React
  // Compiler cannot optimise the re-render away (unlike the unused-tick pattern).
  const [displayMs, setDisplayMs] = useState(0);
  const timerRef = useRef<typeof timer>(undefined);
  timerRef.current = timer;

  useEffect(() => {
    // Immediately snapshot the current elapsed time whenever the timer changes.
    setDisplayMs(timer ? computeElapsedMs(timer) : 0);

    if (!timer || timer.pausedAt) return; // Paused or no timer — no interval needed.

    const id = setInterval(() => {
      if (timerRef.current) setDisplayMs(computeElapsedMs(timerRef.current));
    }, 1000);
    return () => clearInterval(id);
  // Re-run only when meaningful timer fields change (avoids re-running on every render).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer?.startedAt, timer?.pausedAt, timer?.totalPausedMs]);

  // Refresh when the app returns to foreground (handles background time drift).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && timerRef.current) {
        setDisplayMs(computeElapsedMs(timerRef.current));
      }
    });
    return () => sub.remove();
  }, []);

  const elapsedMs = displayMs;

  const lessonTasks = data.tasks.filter((t) => t.kind === 'private_lesson');

  // ── Controls ────────────────────────────────────────────────────────────
  const handleStart = () => {
    setActiveTimer({
      startedAt: new Date().toISOString(),
      totalPausedMs: 0,
      lessonTaskId,
      subject: subject.trim() || 'Genel çalışma',
      description: description.trim(),
    });
  };

  const handlePause = () => {
    if (!timer) return;
    setActiveTimer({ ...timer, pausedAt: new Date().toISOString() });
  };

  const handleResume = () => {
    if (!timer || !timer.pausedAt) return;
    const additionalPaused =
      new Date().getTime() - new Date(timer.pausedAt).getTime();
    setActiveTimer({
      ...timer,
      pausedAt: undefined,
      totalPausedMs: timer.totalPausedMs + additionalPaused,
    });
  };

  const handleReset = () => {
    Alert.alert('Sayacı sıfırla', 'Aktif çalışma oturumu iptal edilecek.', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Sıfırla',
        style: 'destructive',
        onPress: () => {
          setActiveTimer(undefined);
          setSubject('');
          setDescription('');
          setLessonTaskId(undefined);
        },
      },
    ]);
  };

  const handleFinish = () => {
    if (!timer) return;
    const endedAt = timer.pausedAt ?? new Date().toISOString();
    const frozenTimer = { ...timer, pausedAt: endedAt };
    const durationMs = computeElapsedMs(frozenTimer);
    const pausedMs = frozenTimer.totalPausedMs; // accumulated pauses only
    const dateStr = frozenTimer.startedAt.slice(0, 10);
    const startTime = frozenTimer.startedAt.slice(11, 16);
    const endTime = endedAt.slice(11, 16);
    const lessonTask = frozenTimer.lessonTaskId
      ? data.tasks.find((t) => t.id === frozenTimer.lessonTaskId)
      : null;

    const lines: string[] = [];
    if (lessonTask) lines.push(`📚 Ders: ${lessonTask.title}`);
    if (frozenTimer.subject && frozenTimer.subject !== 'Genel çalışma')
      lines.push(`📝 Konu: ${frozenTimer.subject}`);
    lines.push(`⏱ Süre: ${formatDuration(durationMs)}`);
    lines.push(`🕐 ${startTime} → ${endTime}`);
    if (pausedMs > 0) lines.push(`⏸ Duraklama: ${formatDuration(pausedMs)}`);
    if (frozenTimer.description) lines.push(`💬 ${frozenTimer.description}`);

    Alert.alert('✅ Oturum tamamlandı', lines.join('\n'), [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Kaydet',
        onPress: () => {
          addStudySession({
            lessonTaskId: frozenTimer.lessonTaskId,
            subject: frozenTimer.subject || 'Genel çalışma',
            description: frozenTimer.description,
            date: dateStr,
            startedAt: frozenTimer.startedAt,
            endedAt,
            durationMs,
            pausedMs: Math.max(0, pausedMs),
          });
          setActiveTimer(undefined);
          setSubject('');
          setDescription('');
          setLessonTaskId(undefined);
        },
      },
    ]);
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: colors.muted, color: colors.foreground, borderRadius: colors.radius },
  ];

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <View
      style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 12 }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingBottom: Platform.OS === 'web' ? 190 : 150,
          paddingTop: 8,
        }}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader title="Çalışma Sayacı" subtitle="Çalışma süreni takip et" />

        {/* ── Timer display ─────────────────────────────────────────────── */}
        <Card style={styles.timerCard}>
          <Text
            style={[
              styles.timerDisplay,
              { color: timer ? colors.primary : colors.mutedForeground },
            ]}
          >
            {formatTimerDisplay(elapsedMs)}
          </Text>
          {timer && (
            <Text style={{ color: colors.mutedForeground, textAlign: 'center', marginTop: 6 }}>
              {timer.subject}
              {timer.pausedAt ? ' • Duraklatıldı' : ' • Çalışıyor'}
            </Text>
          )}
        </Card>

        {/* ── Controls ──────────────────────────────────────────────────── */}
        <View style={styles.controls}>
          {!timer ? (
            <Pressable
              onPress={handleStart}
              style={[styles.ctrlBtn, styles.ctrlBtnPrimary, { backgroundColor: colors.primary }]}
            >
              <Ionicons name="play" size={22} color={colors.primaryForeground} />
              <Text style={[styles.ctrlLabel, { color: colors.primaryForeground }]}>Başlat</Text>
            </Pressable>
          ) : timer.pausedAt ? (
            <>
              <Pressable
                onPress={handleResume}
                style={[styles.ctrlBtn, styles.ctrlBtnPrimary, { backgroundColor: colors.primary }]}
              >
                <Ionicons name="play" size={22} color={colors.primaryForeground} />
                <Text style={[styles.ctrlLabel, { color: colors.primaryForeground }]}>Devam</Text>
              </Pressable>
              <Pressable
                onPress={handleFinish}
                style={[styles.ctrlBtn, { backgroundColor: '#22C55E' }]}
              >
                <Ionicons name="stop" size={22} color="#fff" />
                <Text style={[styles.ctrlLabel, { color: '#fff' }]}>Bitir</Text>
              </Pressable>
              <Pressable
                onPress={handleReset}
                style={[styles.ctrlBtn, { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }]}
              >
                <Ionicons name="refresh" size={22} color={colors.foreground} />
                <Text style={[styles.ctrlLabel, { color: colors.foreground }]}>Sıfırla</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                onPress={handlePause}
                style={[styles.ctrlBtn, { backgroundColor: '#F59E0B' }]}
              >
                <Ionicons name="pause" size={22} color="#fff" />
                <Text style={[styles.ctrlLabel, { color: '#fff' }]}>Duraklat</Text>
              </Pressable>
              <Pressable
                onPress={handleFinish}
                style={[styles.ctrlBtn, { backgroundColor: '#22C55E' }]}
              >
                <Ionicons name="stop" size={22} color="#fff" />
                <Text style={[styles.ctrlLabel, { color: '#fff' }]}>Bitir</Text>
              </Pressable>
            </>
          )}
        </View>

        {/* ── Setup form (only when no timer running) ───────────────────── */}
        {!timer && (
          <View style={{ paddingHorizontal: 14, marginTop: 4 }}>
            {/* Lesson picker */}
            {lessonTasks.length > 0 && (
              <>
                <Text style={[styles.label, { color: colors.mutedForeground }]}>
                  Ders (opsiyonel)
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.pillRow}>
                    <Pressable
                      onPress={() => setLessonTaskId(undefined)}
                      style={[
                        styles.pill,
                        {
                          backgroundColor: !lessonTaskId ? colors.primary : colors.card,
                          borderColor: !lessonTaskId ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: !lessonTaskId ? colors.primaryForeground : colors.foreground,
                          fontWeight: '600',
                          fontSize: 13,
                        }}
                      >
                        Genel
                      </Text>
                    </Pressable>
                    {lessonTasks.map((t) => (
                      <Pressable
                        key={t.id}
                        onPress={() => setLessonTaskId(t.id)}
                        style={[
                          styles.pill,
                          {
                            backgroundColor:
                              lessonTaskId === t.id ? colors.primary : colors.card,
                            borderColor:
                              lessonTaskId === t.id ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color:
                              lessonTaskId === t.id
                                ? colors.primaryForeground
                                : colors.foreground,
                            fontWeight: '600',
                            fontSize: 13,
                          }}
                        >
                          {t.title}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              </>
            )}

            <Text style={[styles.label, { color: colors.mutedForeground }]}>Konu</Text>
            <TextInput
              value={subject}
              onChangeText={setSubject}
              placeholder="Çalıştığın konu"
              placeholderTextColor={colors.mutedForeground}
              style={inputStyle}
            />

            <Text style={[styles.label, { color: colors.mutedForeground }]}>
              Açıklama (opsiyonel)
            </Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Notlar..."
              placeholderTextColor={colors.mutedForeground}
              style={[inputStyle, { minHeight: 60, marginBottom: 8 }]}
              multiline
            />
          </View>
        )}

        {/* ── Session history ────────────────────────────────────────────── */}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          Geçmiş oturumlar
        </Text>

        {data.studySessions.length === 0 ? (
          <EmptyState
            icon="time-outline"
            title="Henüz oturum yok"
            text="Sayacı başlat ve çalışmayı tamamla, kayıtlar burada görünecek."
          />
        ) : (
          data.studySessions.map((s) => {
            const lesson = s.lessonTaskId
              ? data.tasks.find((t) => t.id === s.lessonTaskId)
              : null;
            return (
              <Card key={s.id} style={styles.sessionCard}>
                <View style={styles.sessionRow}>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{ fontSize: 15, fontWeight: '700', color: colors.foreground }}
                      numberOfLines={1}
                    >
                      {s.subject}
                    </Text>
                    <Text
                      style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 3 }}
                    >
                      {lesson ? `${lesson.title} • ` : ''}
                      {s.date} • {s.startedAt.slice(11, 16)}–{s.endedAt.slice(11, 16)}
                    </Text>
                    {s.description ? (
                      <Text
                        style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 2 }}
                        numberOfLines={1}
                      >
                        {s.description}
                      </Text>
                    ) : null}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text
                      style={{
                        fontWeight: '800',
                        fontSize: 15,
                        color: colors.primary,
                      }}
                    >
                      {formatDuration(s.durationMs)}
                    </Text>
                    <Pressable
                      onPress={() =>
                        Alert.alert('Oturumu sil', 'Bu kayıt silinecek.', [
                          { text: 'İptal', style: 'cancel' },
                          {
                            text: 'Sil',
                            style: 'destructive',
                            onPress: () => deleteStudySession(s.id),
                          },
                        ])
                      }
                      hitSlop={10}
                      style={{ marginTop: 6 }}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.mutedForeground} />
                    </Pressable>
                  </View>
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  timerCard: {
    marginHorizontal: 14,
    marginBottom: 16,
    alignItems: 'center',
    paddingVertical: 28,
  },
  timerDisplay: { fontSize: 56, fontWeight: '800', fontVariant: ['tabular-nums'] },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 20,
    paddingHorizontal: 14,
  },
  ctrlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 14,
    gap: 6,
  },
  ctrlBtnPrimary: { flex: 1.4 },
  ctrlLabel: { fontWeight: '700', fontSize: 15 },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 6,
  },
  sessionCard: { marginHorizontal: 14, marginBottom: 8 },
  sessionRow: { flexDirection: 'row', alignItems: 'flex-start' },
  label: { fontSize: 13, fontWeight: '600', marginTop: 14, marginBottom: 8 },
  pillRow: { flexDirection: 'row', marginBottom: 4 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 8,
  },
  input: { paddingHorizontal: 15, paddingVertical: 13, fontSize: 15 },
});
