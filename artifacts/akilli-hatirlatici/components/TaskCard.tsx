import React, { useRef } from 'react';
import {
  Animated,
  Dimensions,
  PanResponder,
  StyleSheet,
  Text,
  View,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/contexts/AppContext';
import { Task } from '@/types/app';
import { repeatLabel } from '@/utils/date';

const SCREEN_W = Dimensions.get('window').width;
const DELETE_THRESHOLD = SCREEN_W * 0.45; // %45 kaydırınca sil

const priorityLabel: Record<Task['priority'], string> = {
  dusuk: 'DÜŞÜK',
  normal: 'NORMAL',
  yuksek: 'YÜKSEK',
};

export function TaskCard({ task }: { task: Task }) {
  const colors = useColors();
  const { data, toggleTask, deleteTask } = useApp();

  const translateX = useRef(new Animated.Value(0)).current;
  const hapticFired = useRef(false);

  // kırmızı arka planın genişliği kartın kaydığı kadar büyür
  const deleteWidth = translateX.interpolate({
    inputRange: [-SCREEN_W, 0],
    outputRange: [SCREEN_W, 0],
    extrapolate: 'clamp',
  });

  // threshold geçilince ikon büyür
  const iconScale = translateX.interpolate({
    inputRange: [-SCREEN_W, -DELETE_THRESHOLD, -DELETE_THRESHOLD + 1, 0],
    outputRange: [1.4, 1.4, 1, 1],
    extrapolate: 'clamp',
  });

  const snap = (toValue: number, done?: () => void) =>
    Animated.spring(translateX, {
      toValue,
      useNativeDriver: false,
      bounciness: 0,
    }).start(done);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: (_, g) => {
        const val = Math.min(0, g.dx);
        translateX.setValue(val);

        // threshold geçilince titreşim ver (bir kez)
        if (val <= -DELETE_THRESHOLD && !hapticFired.current) {
          hapticFired.current = true;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        } else if (val > -DELETE_THRESHOLD) {
          hapticFired.current = false;
        }
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx < -DELETE_THRESHOLD) {
          // threshold geçildiyse ekranın dışına fırlat ve sil
          Animated.timing(translateX, {
            toValue: -SCREEN_W,
            duration: 220,
            useNativeDriver: false,
          }).start(() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            deleteTask(task.id);
          });
        } else {
          snap(0);
        }
      },
      onPanResponderTerminate: () => snap(0),
    }),
  ).current;

  const toggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    toggleTask(task.id);
  };

  const category = data.categories.find((c) => c.id === task.categoryId);
  const isHigh = task.priority === 'yuksek';

  return (
    <View style={styles.wrap}>
      {/* Kırmızı arka plan — kartın arkasında, sağdan sola büyür */}
      <Animated.View
        style={[
          styles.deleteBackground,
          { backgroundColor: colors.destructive, width: deleteWidth },
        ]}
      >
        <Animated.View style={{ transform: [{ scale: iconScale }] }}>
          <Ionicons name="trash-outline" size={22} color={colors.destructiveForeground} />
        </Animated.View>
      </Animated.View>

      {/* Kaydırılabilir kart */}
      <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX }] }}>
        <Pressable
          onPress={toggle}
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderRadius: colors.radius,
              borderLeftWidth: isHigh ? 3 : 0,
              borderLeftColor: colors.destructive,
            },
          ]}
        >
          <View
            style={[
              styles.check,
              {
                borderColor: task.completed ? colors.primary : colors.border,
                backgroundColor: task.completed ? colors.primary : 'transparent',
              },
            ]}
          >
            {task.completed && <Ionicons name="checkmark" color={colors.primaryForeground} size={14} />}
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
                {task.kind === 'private_lesson' ? ` • ₺${(task.lessonFee || 0).toLocaleString('tr-TR')}` : ''}
              </Text>
            </View>
          </View>
          <View
            style={[
              styles.priority,
              { backgroundColor: isHigh ? colors.destructive + '22' : colors.secondary },
            ]}
          >
            <Text style={{ fontSize: 10, fontWeight: '700', color: isHigh ? colors.destructive : colors.accentForeground }}>
              {priorityLabel[task.priority]}
            </Text>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 20, marginBottom: 10, borderRadius: 20, overflow: 'hidden' },
  deleteBackground: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 20,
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
