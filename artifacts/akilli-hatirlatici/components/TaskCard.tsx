import React, { useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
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

// ─── Resim kaynakları ─────────────────────────────────────────────────────────
const IMG_BITKILER  = require('../assets/images/card-bitkiler.png');
const IMG_SAGLIK    = require('../assets/images/card-saglik.png');
const IMG_COMPOSITE = require('../assets/images/card-composite.png');

// Composite image: 1536 × 1024 px, 7 kart
// Her satır kaynak y-koordinatı (source pixels)
const COMPOSITE_W       = 1536;
const COMPOSITE_H       = 1024;
const COMPOSITE_ROWS    = 7;
const COMPOSITE_GAP     = 8;
const COMPOSITE_ROW_H   = (COMPOSITE_H - COMPOSITE_GAP * (COMPOSITE_ROWS + 1)) / COMPOSITE_ROWS; // ≈137

const COMPOSITE_ROW_Y: Record<string, number> = {
  hayvan:    COMPOSITE_GAP + 0 * (COMPOSITE_ROW_H + COMPOSITE_GAP), // satır 1
  okul:      COMPOSITE_GAP + 1 * (COMPOSITE_ROW_H + COMPOSITE_GAP), // satır 2
  ozel_ders: COMPOSITE_GAP + 1 * (COMPOSITE_ROW_H + COMPOSITE_GAP), // satır 2 (okul ile aynı)
  alisveris: COMPOSITE_GAP + 2 * (COMPOSITE_ROW_H + COMPOSITE_GAP), // satır 3
  // satır 4 = sağlık → dedicated image
  odemeler:  COMPOSITE_GAP + 4 * (COMPOSITE_ROW_H + COMPOSITE_GAP), // satır 5
  ev:        COMPOSITE_GAP + 5 * (COMPOSITE_ROW_H + COMPOSITE_GAP), // satır 6
  diger:     COMPOSITE_GAP + 6 * (COMPOSITE_ROW_H + COMPOSITE_GAP), // satır 7
  kisisel:   COMPOSITE_GAP + 6 * (COMPOSITE_ROW_H + COMPOSITE_GAP), // satır 7 (diğer ile aynı)
  gunluk:    COMPOSITE_GAP + 6 * (COMPOSITE_ROW_H + COMPOSITE_GAP), // satır 7 fallback
};

// Dedicated tek-kart görseller: 1774 × 887 (oran 2:1)
const DEDICATED_IMG: Record<string, ReturnType<typeof require>> = {
  bitkiler: IMG_BITKILER,
  saglik:   IMG_SAGLIK,
};

// ─── Kart arka planı bileşeni ─────────────────────────────────────────────────
function CardArtwork({ categoryId, kindIsLesson, cardHeight }: {
  categoryId: string | undefined;
  kindIsLesson: boolean;
  cardHeight: number;
}) {
  const key = kindIsLesson ? 'ozel_ders' : (categoryId ?? '');

  if (cardHeight < 4) return null;

  // Dedicated tek-kart görsel (bitkiler, sağlık)
  const dedicated = DEDICATED_IMG[key];
  if (dedicated) {
    // 1774×887 görsel → yüksekliği kart yüksekliğine sığdır, sağa yasla
    // Çizim sağ yarısında, bu yüzden genişliği 2× yaparak taşır ve sağ kısım görünür
    const imgW = cardHeight * 2.5; // biraz fazla geniş → sağ bölüm kırpılır
    const imgH = cardHeight;
    return (
      <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
        <Image
          source={dedicated}
          style={{ position: 'absolute', right: 0, bottom: 0, width: imgW, height: imgH * 2, top: -imgH * 0.5 }}
          resizeMode="cover"
        />
      </View>
    );
  }

  // Composite'ten doğru satırı kes
  const rowY = COMPOSITE_ROW_Y[key];
  if (rowY === undefined) return null;

  // Composite'i kart yüksekliğine göre ölçekle:
  // Bir satır = COMPOSITE_ROW_H px kaynak → cardHeight px uygulama
  const scale = cardHeight / COMPOSITE_ROW_H;
  const scaledW = COMPOSITE_W * scale;
  const scaledH = COMPOSITE_H * scale;
  const topOffset = -(rowY * scale); // bu satırı üste getir

  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
      <Image
        source={IMG_COMPOSITE}
        style={{
          position: 'absolute',
          right: 0,
          top: topOffset,
          width: scaledW,
          height: scaledH,
        }}
        resizeMode="stretch"
      />
    </View>
  );
}

// ─── Ana bileşen ──────────────────────────────────────────────────────────────
export function TaskCard({ task }: { task: Task }) {
  const colors = useColors();
  const { data, toggleTask, deleteTask } = useApp();
  const { showToast } = useToast();
  const { lockScroll, unlockScroll } = useScrollLock();

  const translateX   = useRef(new Animated.Value(0)).current;
  const heightAnim   = useRef(new Animated.Value(1)).current;
  const [cardHeight, setCardHeight] = useState(80);

  const hapticFired    = useRef(false);
  const deleteTimer    = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingDelete  = useRef(false);

  const onLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) setCardHeight(h);
  };

  const animatedContainerHeight = heightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, cardHeight + 10],
  });

  const flyOutAndCollapse = () => {
    Animated.parallel([
      Animated.timing(translateX, { toValue: -SCREEN_W, duration: 240, useNativeDriver: false }),
      Animated.timing(heightAnim, { toValue: 0, duration: 300, delay: 100, useNativeDriver: false }),
    ]).start();
  };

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

  const category      = data.categories.find((c) => c.id === task.categoryId);
  const isHigh        = task.priority === 'yuksek';
  const kindIsLesson  = task.kind === 'private_lesson';

  // Swipe delete arka planı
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
            <Ionicons name="trash-outline" size={22} color={colors.destructiveForeground} />
          </Animated.View>
        </Animated.View>

        {/* Kart */}
        <Animated.View {...pan.panHandlers} onLayout={onLayout} style={{ transform: [{ translateX }] }}>
          <View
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
            {/* Kategori görsel arka planı */}
            <CardArtwork
              categoryId={task.categoryId}
              kindIsLesson={kindIsLesson}
              cardHeight={cardHeight}
            />

            {/* Sol tarafta kategori renginden hafif bir gradient perdesi — görselin üstüne yazılar okunabilsin */}
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: category?.color
                    ? category.color + '99'   // ~60% opak renk perdesi
                    : colors.card + 'CC',
                },
              ]}
            />

            {/* İçerik — perde üzerinde */}
            <View style={styles.content}>
              <Pressable
                onPress={toggle}
                style={[
                  styles.check,
                  {
                    borderColor: task.completed ? '#fff' : 'rgba(255,255,255,0.6)',
                    backgroundColor: task.completed ? 'rgba(255,255,255,0.9)' : 'transparent',
                  },
                ]}
              >
                {task.completed && <Ionicons name="checkmark" color={category?.color ?? colors.primary} size={14} />}
              </Pressable>

              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.name,
                    { color: '#fff' },
                    task.completed && { textDecorationLine: 'line-through', opacity: 0.55 },
                  ]}
                  numberOfLines={1}
                >
                  {task.title}
                </Text>
                <View style={styles.meta}>
                  <Text style={[styles.small, { color: 'rgba(255,255,255,0.75)' }]}>{task.time}</Text>
                  <View style={[styles.dot, { backgroundColor: 'rgba(255,255,255,0.7)' }]} />
                  <Text style={[styles.small, { color: 'rgba(255,255,255,0.75)' }]} numberOfLines={1}>
                    {kindIsLesson ? 'Özel ders' : category?.name}
                    {' • '}
                    {repeatLabel(task.repeat)}
                    {kindIsLesson ? ` • ₺${(task.lessonFee || 0).toLocaleString('tr-TR')}` : ''}
                  </Text>
                </View>
              </View>

              <View style={[styles.badge, { backgroundColor: 'rgba(0,0,0,0.35)' }]}>
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#fff' }}>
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
  card: { flexDirection: 'row', alignItems: 'center', minHeight: 74 },
  content: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    gap: 12, paddingHorizontal: 14, paddingVertical: 14,
  },
  check: {
    width: 26, height: 26, borderRadius: 8, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  name: { fontSize: 16, fontWeight: '700' },
  meta: { flexDirection: 'row', alignItems: 'center', marginTop: 4, flexWrap: 'wrap' },
  small: { fontSize: 12 },
  dot: { width: 5, height: 5, borderRadius: 3, marginHorizontal: 5 },
  badge: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 },
});
