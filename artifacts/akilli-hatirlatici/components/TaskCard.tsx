import React, { useRef } from 'react';
import {
  Alert,
  Animated,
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
import { Task } from '@/types/app';
import { repeatLabel } from '@/utils/date';

const priorityLabel: Record<Task['priority'], string> = {
  dusuk: 'DÜŞÜK',
  normal: 'NORMAL',
  yuksek: 'YÜKSEK',
};

export function TaskCard({ task }: { task: Task }) {
  const colors = useColors();
  const { data, toggleTask, deleteTask } = useApp();
  const translateX = useRef(new Animated.Value(0)).current;

  const open = (value: number) => {
    Animated.spring(translateX, { toValue: value, useNativeDriver: true, bounciness: 0 }).start();
  };

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => translateX.setValue(Math.max(-88, Math.min(0, g.dx))),
      onPanResponderRelease: (_, g) => open(g.dx < -44 ? -84 : 0),
      onPanResponderTerminate: () => open(0),
    }),
  ).current;

  const remove = () =>
    Alert.alert('Görev silinsin mi?', `"${task.title}" kalıcı olarak silinecek.`, [
      { text: 'Vazgeç', style: 'cancel', onPress: () => open(0) },
      { text: 'Sil', style: 'destructive', onPress: () => deleteTask(task.id) },
    ]);

  const toggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    toggleTask(task.id);
  };

  const category = data.categories.find((c) => c.id === task.categoryId);
  const isHigh = task.priority === 'yuksek';

  return (
    <View style={styles.wrap}>
      <Pressable
        style={[styles.delete, { backgroundColor: colors.destructive, borderRadius: colors.radius }]}
        onPress={remove}
      >
        <Ionicons name="trash-outline" size={20} color={colors.destructiveForeground} />
        <Text style={{ color: colors.destructiveForeground, fontWeight: '700', fontSize: 11, marginTop: 3 }}>
          Sil
        </Text>
      </Pressable>
      <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX }] }}>
        <View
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
          <Pressable
            onPress={toggle}
            style={[
              styles.check,
              {
                borderColor: task.completed ? colors.primary : colors.border,
                backgroundColor: task.completed ? colors.primary : 'transparent',
              },
            ]}
          >
            {task.completed && <Ionicons name="checkmark" color={colors.primaryForeground} size={14} />}
          </Pressable>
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
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 20, marginBottom: 10, borderRadius: 20, overflow: 'hidden' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  delete: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 84,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
