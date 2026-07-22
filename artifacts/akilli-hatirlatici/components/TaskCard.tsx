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

// ─── Kategori tema tanımları ──────────────────────────────────────────────────
type CategoryTheme = {
  bg: string;          // kart arka plan rengi
  dot: string;         // nokta ve rozet rengi
  icons: string[];     // illüstrasyon emojileri (büyükten küçüğe)
};

const THEMES: Record<string, CategoryTheme> = {
  bitkiler:  { bg: '#0d2818', dot: '#22C55E', icons: ['🪴', '🌿', '🫧'] },
  saglik:    { bg: '#2a0d0d', dot: '#EF4444', icons: ['💊', '🩺', '❤️'] },
  hayvan:    { bg: '#1a0d2e', dot: '#A855F7', icons: ['🐱', '🐕', '🦜'] },
  okul:      { bg: '#0d1a2e', dot: '#3B82F6', icons: ['📚', '📖', '✏️'] },
  ozel_ders: { bg: '#0d1a2e', dot: '#3B82F6', icons: ['📚', '📖', '✏️'] },
  alisveris: { bg: '#0d2420', dot: '#10B981', icons: ['🛍️', '🛒', '🧺'] },
  odemeler:  { bg: '#2a1a00', dot: '#F59E0B', icons: ['💳', '💰', '🪙'] },
  ev:        { bg: '#0d1f2a', dot: '#06B6D4', icons: ['🛋️', '🧹', '🪴'] },
  kisisel:   { bg: '#2a0d1f', dot: '#EC4899', icons: ['⚙️', '🔧', '🪛'] },
  diger:     { bg: '#141414', dot: '#94A3B8', icons: ['⚙️', '🔧', '🪛'] },
  gunluk:    { bg: '#1a1030', dot: '#6366F1', icons: ['⭐', '✨', '📅'] },
};

const DEFAULT_THEME: CategoryTheme = {
  bg: '#1a1a2e',
  dot: '#6366F1',
  icons: ['📋', '✅'],
};

// ─── Sağ taraf illüstrasyon paneli ───────────────────────────────────────────
function Illustration({ icons }: { icons: string[] }) {
  return (
    <View style={styles.illustrationWrap} pointerEvents="none">
      {/* Arka büyük emoji */}
      <Text style={styles.iconBack}>{icons[1] ?? icons[0]}</Text>
      {/* Ön büyük emoji */}
      <Text style={styles.iconFront}>{icons[0]}</Text>
      {/* Küçük aksan emoji */}
      {icons[2] && <Text style={styles.iconAccent}>{icons[2]}</Text>}
    </View>
  );
}

// ─── Ana bileşen ──────────────────────────────────────────────────────────────
export function TaskCard({ task }: { task: Task }) {
  const colors = useColors();
  const { data, toggleTask, deleteTask } = useApp();
  const { showToast } = useToast();
  const { lockScroll, unlockScroll } = useScrollLock();

  const translateX  = useRef(new Animated.Value(0)).current;
  const heightAnim  = useRef(new Animated.Value(1)).current;
  const [cardHeight, setCardHeight] = useState(80);

  const hapticFired   = useRef(false);
  const deleteTimer   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingDelete = useRef(false);

  const onLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) setCardHeight(h);
  };

  const animatedContainerHeight = heightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, cardHeight + 10],
  });

  const flyOutAndCollapse = () =>
    Animated.parallel([
      Animated.timing(translateX, { toValue: -SCREEN_W, duration: 240, useNativeDriver: false }),
      Animated.timing(heightAnim, { toValue: 0, duration: 300, delay: 100, useNativeDriver: false }),
    ]).start();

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
    flyOutAndCollapse();
    showToast(`"${task.title}" silindi`, () => {
      if (deleteTimer.current) clearTimeout(deleteTimer.current);
      flyBack();
    });
    deleteTimer.current = setTimeout(() => {
      if (pendingDelete.current) deleteTask(task.id);
    }, 4000);
  };

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3,
      onPanResponderGrant: () => lockScroll(),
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
        if (g.dx < -DIST_THRESHOLD || g.vx < -VEL_THRESHOLD) {
          triggerDelete();
        } else {
          Animated.spring(translateX, { toValue: 0, useNativeDriver: false, bounciness: 0 }).start();
        }
      },
      onPanResponderTerminate: () => {
        unlockScroll();
        if (!pendingDelete.current)
          Animated.spring(translateX, { toValue: 0, useNativeDriver: false, bounciness: 0 }).start();
      },
    }),
  ).current;

  const toggle = () => {
    if (pendingDelete.current) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    toggleTask(task.id);
  };

  const category     = data.categories.find((c) => c.id === task.categoryId);
  const isHigh       = task.priority === 'yuksek';
  const kindIsLesson = task.kind === 'private_lesson';
  const themeKey     = kindIsLesson ? 'ozel_ders' : (task.categoryId ?? '');
  const theme        = THEMES[themeKey] ?? DEFAULT_THEME;

  const deleteWidth = translateX.interpolate({
    inputRange: [-SCREEN_W, 0], outputRange: [SCREEN_W, 0], extrapolate: 'clamp',
  });
  const iconScale = translateX.interpolate({
    inputRange: [-SCREEN_W, -DIST_THRESHOLD, -DIST_THRESHOLD + 10, 0],
    outputRange: [1.35, 1.35, 1, 1], extrapolate: 'clamp',
  });

  return (
    <Animated.View style={{ height: animatedContainerHeight, overflow: 'hidden' }}>
      <View style={[styles.wrap, { borderRadius: colors.radius }]}>

        {/* Kırmızı silme arka planı */}
        <Animated.View style={[styles.deleteBackground, { backgroundColor: colors.destructive, width: deleteWidth }]}>
          <Animated.View style={{ transform: [{ scale: iconScale }] }}>
            <Ionicons name="trash-outline" size={22} color="#fff" />
          </Animated.View>
        </Animated.View>

        {/* Kart */}
        <Animated.View {...pan.panHandlers} onLayout={onLayout} style={{ transform: [{ translateX }] }}>
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.bg,
                borderRadius: colors.radius,
                borderLeftWidth: isHigh ? 3 : 0,
                borderLeftColor: theme.dot,
                overflow: 'hidden',
              },
            ]}
          >
            {/* Sağ illüstrasyon */}
            <Illustration icons={theme.icons} />

            {/* Sol içerik */}
            <View style={styles.content}>
              {/* Tamamlandı checkbox */}
              <Pressable
                onPress={toggle}
                style={[
                  styles.check,
                  {
                    borderColor: task.completed ? theme.dot : 'rgba(255,255,255,0.4)',
                    backgroundColor: task.completed ? theme.dot : 'transparent',
                  },
                ]}
              >
                {task.completed && (
                  <Ionicons name="checkmark" color="#fff" size={14} />
                )}
              </Pressable>

              {/* Başlık + meta */}
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.name,
                    task.completed && { textDecorationLine: 'line-through', opacity: 0.5 },
                  ]}
                  numberOfLines={1}
                >
                  {task.title}
                </Text>
                <View style={styles.meta}>
                  <Text style={styles.small}>{task.time}</Text>
                  <View style={[styles.dot, { backgroundColor: theme.dot }]} />
                  <Text style={styles.small} numberOfLines={1}>
                    {kindIsLesson ? 'Özel ders' : category?.name}
                    {' • '}
                    {repeatLabel(task.repeat)}
                    {kindIsLesson ? ` • ₺${(task.lessonFee || 0).toLocaleString('tr-TR')}` : ''}
                  </Text>
                </View>
              </View>

              {/* Öncelik rozeti */}
              <View style={[styles.badge, { backgroundColor: theme.dot + '33', borderColor: theme.dot + '55', borderWidth: 1 }]}>
                <Text style={[styles.badgeText, { color: theme.dot }]}>
                  {priorityLabel[task.priority]}
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 20, marginBottom: 10, overflow: 'hidden' },

  deleteBackground: {
    position: 'absolute', right: 0, top: 0, bottom: 0,
    alignItems: 'center', justifyContent: 'center', paddingRight: 22,
  },

  card: { flexDirection: 'row', alignItems: 'stretch', minHeight: 74 },

  // İçerik sol yarı
  content: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    gap: 12, paddingHorizontal: 14, paddingVertical: 14,
    // Sağ tarafın emojilerinin arkasında içerik kaybolmasın
    marginRight: 100,
  },

  check: {
    width: 26, height: 26, borderRadius: 8, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },

  name: { fontSize: 15, fontWeight: '700', color: '#fff' },
  meta: { flexDirection: 'row', alignItems: 'center', marginTop: 4, flexWrap: 'wrap' },
  small: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },
  dot: { width: 5, height: 5, borderRadius: 3, marginHorizontal: 5 },

  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, flexShrink: 0 },
  badgeText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },

  // İllüstrasyon — kartın sağ tarafında konumlanır
  illustrationWrap: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 130,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: 10,
    paddingVertical: 6,
  },
  iconBack: {
    position: 'absolute',
    right: 50,
    bottom: 2,
    fontSize: 52,
    opacity: 0.55,
    transform: [{ rotate: '-12deg' }, { scale: 0.85 }],
  },
  iconFront: {
    position: 'absolute',
    right: 8,
    bottom: 4,
    fontSize: 58,
    opacity: 0.9,
    transform: [{ rotate: '8deg' }],
  },
  iconAccent: {
    position: 'absolute',
    right: 56,
    top: 4,
    fontSize: 26,
    opacity: 0.5,
    transform: [{ rotate: '15deg' }],
  },
});
