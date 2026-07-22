import React, { useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  LayoutChangeEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/contexts/AppContext';
import { useToast } from '@/contexts/ToastContext';
import { useScrollLock } from '@/contexts/ScrollLockContext';
import { Task } from '@/types/app';
import { repeatLabel } from '@/utils/date';

const SCREEN_W = Dimensions.get('window').width;
const DIST_THRESHOLD = SCREEN_W * 0.42;
const VEL_THRESHOLD = 0.6;

const priorityLabel: Record<Task['priority'], string> = {
  dusuk: 'DÜŞÜK',
  normal: 'NORMAL',
  yuksek: 'YÜKSEK',
};

// Kategori id → [emoji1, emoji2?]
// okul ve özel_ders aynı; kisisel ve diger aynı
const CATEGORY_EMOJI: Record<string, string> = {
  gunluk:    '☀️✨',
  okul:      '📚📖',
  ozel_ders: '📚📖',
  saglik:    '💊❤️',
  alisveris: '🛍️🛒',
  ev:        '🛋️🧹',
  bitkiler:  '🪴🌿',
  hayvan:    '🐾🐱',
  odemeler:  '💳💰',
  kisisel:   '⚙️🔧',
  diger:     '⚙️🔧',
};

export function TaskCard({ task }: { task: Task }) {
  const colors = useColors();
  const { data, toggleTask, deleteTask } = useApp();
  const { showToast } = useToast();

  // Swipe animasyonu
  const translateX = useRef(new Animated.Value(0)).current;
  // Kart yüksekliği animasyonu (silince collapse)
  const heightAnim = useRef(new Animated.Value(1)).current;
  const [cardHeight, setCardHeight] = useState(72);

  const { lockScroll, unlockScroll } = useScrollLock();
  const hapticFired = useRef(false);
  const deleteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingDelete = useRef(false);

  const onLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) setCardHeight(h);
  };

  const animatedContainerHeight = heightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, cardHeight + 10], // +10 = marginBottom
  });

  // Kartı sola fırlat + collapse
  const flyOutAndCollapse = (then: () => void) => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: -SCREEN_W,
        duration: 240,
        useNativeDriver: false,
      }),
      Animated.timing(heightAnim, {
        toValue: 0,
        duration: 300,
        delay: 100,
        useNativeDriver: false,
      }),
    ]).start(then);
  };

  // Kartı geri getir
  const flyBack = () => {
    pendingDelete.current = false;
    Animated.parallel([
      Animated.spring(translateX, { toValue: 0, useNativeDriver: false, bounciness: 6 }),
      Animated.spring(heightAnim, { toValue: 1, useNativeDriver: false, bounciness: 4 }),
    ]).start();
  };

  const triggerDelete = () => {
    if (pendingDelete.current) return;
    pendingDelete.current = true;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    flyOutAndCollapse(() => {});

    // Toast göster — kullanıcı "Geri Al"a basarsa iptal et
    showToast(`"${task.title}" silindi`, () => {
      if (deleteTimer.current) clearTimeout(deleteTimer.current);
      flyBack();
    });

    // 4 saniye sonra gerçekten sil
    deleteTimer.current = setTimeout(() => {
      if (pendingDelete.current) deleteTask(task.id);
    }, 4000);
  };

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3,

      onPanResponderGrant: () => {
        lockScroll();
      },

      onPanResponderMove: (_, g) => {
        if (pendingDelete.current) return;
        const val = Math.min(0, g.dx);
        translateX.setValue(val);

        if (val <= -DIST_THRESHOLD && !hapticFired.current) {
          hapticFired.current = true;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        } else if (val > -DIST_THRESHOLD) {
          hapticFired.current = false;
        }
      },

      onPanResponderRelease: (_, g) => {
        unlockScroll();
        if (pendingDelete.current) return;
        const shouldDelete = g.dx < -DIST_THRESHOLD || g.vx < -VEL_THRESHOLD;
        if (shouldDelete) {
          triggerDelete();
        } else {
          Animated.spring(translateX, { toValue: 0, useNativeDriver: false, bounciness: 0 }).start();
        }
      },

      onPanResponderTerminate: () => {
        unlockScroll();
        if (!pendingDelete.current) {
          Animated.spring(translateX, { toValue: 0, useNativeDriver: false, bounciness: 0 }).start();
        }
      },
    }),
  ).current;

  const toggle = () => {
    if (pendingDelete.current) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    toggleTask(task.id);
  };

  const category = data.categories.find((c) => c.id === task.categoryId);
  const isHigh = task.priority === 'yuksek';

  // özel ders kind'ı için okul emojisi, yoksa category id'ye bak
  const emojiKey = task.kind === 'private_lesson' ? 'ozel_ders' : (task.categoryId ?? '');
  const decorEmoji = CATEGORY_EMOJI[emojiKey] ?? '';

  // Kırmızı arka plan genişliği
  const deleteWidth = translateX.interpolate({
    inputRange: [-SCREEN_W, 0],
    outputRange: [SCREEN_W, 0],
    extrapolate: 'clamp',
  });
  const iconScale = translateX.interpolate({
    inputRange: [-SCREEN_W, -DIST_THRESHOLD, -DIST_THRESHOLD + 10, 0],
    outputRange: [1.35, 1.35, 1, 1],
    extrapolate: 'clamp',
  });

  return (
    <Animated.View style={{ height: animatedContainerHeight, overflow: 'hidden' }}>
      <View style={[styles.wrap, { borderRadius: colors.radius }]}>
        {/* Kırmızı arka plan */}
        <Animated.View
          style={[styles.deleteBackground, { backgroundColor: colors.destructive, width: deleteWidth }]}
        >
          <Animated.View style={{ transform: [{ scale: iconScale }] }}>
            <Ionicons name="trash-outline" size={22} color={colors.destructiveForeground} />
          </Animated.View>
        </Animated.View>

        {/* Kart */}
        <Animated.View
          {...pan.panHandlers}
          onLayout={onLayout}
          style={{ transform: [{ translateX }] }}
        >
          <Pressable
            onPress={toggle}
            style={[
              styles.card,
              {
                backgroundColor: colors.card,
                borderRadius: colors.radius,
                borderLeftWidth: isHigh ? 3 : 0,
                borderLeftColor: colors.destructive,
                overflow: 'hidden',
              },
            ]}
          >
            {/* Kategori emoji dekorasyonu — sağ arka planda */}
            {decorEmoji ? (
              <View style={styles.emojiWrap} pointerEvents="none">
                <Text style={styles.emojiText}>{decorEmoji}</Text>
              </View>
            ) : null}

            <View
              style={[
                styles.check,
                {
                  borderColor: task.completed ? colors.primary : colors.border,
                  backgroundColor: task.completed ? colors.primary : 'transparent',
                },
              ]}
            >
              {task.completed && (
                <Ionicons name="checkmark" color={colors.primaryForeground} size={14} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.name,
                  { color: colors.foreground },
                  task.completed && { textDecorationLine: 'line-through', opacity: 0.45 },
                ]}
                numberOfLines={1}
              >
                {task.title}
              </Text>
              <View style={styles.meta}>
                <Text style={[styles.small, { color: colors.mutedForeground }]}>{task.time}</Text>
                <View style={[styles.dot, { backgroundColor: category?.color || '#999' }]} />
                <Text style={[styles.small, { color: colors.mutedForeground }]} numberOfLines={1}>
                  {task.kind === 'private_lesson' ? 'Özel ders' : category?.name}
                  {' • '}
                  {repeatLabel(task.repeat)}
                  {task.kind === 'private_lesson'
                    ? ` • ₺${(task.lessonFee || 0).toLocaleString('tr-TR')}`
                    : ''}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.priority,
                { backgroundColor: isHigh ? colors.destructive + '22' : colors.secondary },
              ]}
            >
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  color: isHigh ? colors.destructive : colors.accentForeground,
                }}
              >
                {priorityLabel[task.priority]}
              </Text>
            </View>
          </Pressable>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 20, marginBottom: 10, overflow: 'hidden' },
  emojiWrap: {
    position: 'absolute',
    right: -8,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    opacity: 0.18,
  },
  emojiText: { fontSize: 52, letterSpacing: -4 },
  deleteBackground: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 22,
  },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  check: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 16, fontWeight: '700' },
  meta: { flexDirection: 'row', alignItems: 'center', marginTop: 5, flexWrap: 'wrap' },
  small: { fontSize: 12 },
  dot: { width: 6, height: 6, borderRadius: 3, marginHorizontal: 6 },
  priority: { paddingHorizontal: 7, paddingVertical: 4, borderRadius: 7 },
});
