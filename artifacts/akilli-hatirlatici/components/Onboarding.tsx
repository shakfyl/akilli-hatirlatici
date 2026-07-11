import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/contexts/AppContext';

const pages: [keyof typeof Ionicons.glyphMap, string, string][] = [
  ['calendar-outline', 'Günlük görevlerini unutma', 'Günün planı her zaman yanında.'],
  ['repeat-outline', 'Tekrarlayan işleri kolayca takip et', 'Rutinlerini yeniden yazmadan sürdür.'],
  ['basket-outline', 'Alışveriş listelerini düzenle', 'İhtiyaçlarını sade listelerde topla.'],
  ['notifications-outline', 'Bildirimlerle zamanında hatırla', 'Doğru zamanda nazik bir hatırlatma al.'],
];

export function Onboarding() {
  const { updateSettings } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const [icon, title, text] = pages[i];
  const isLast = i === pages.length - 1;

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top + 40,
          paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 24),
        },
      ]}
    >
      <View style={[styles.logo, { backgroundColor: colors.secondary }]}>
        <Ionicons name={icon} size={58} color={colors.primary} />
      </View>
      <Text style={[styles.title, { color: colors.foreground }]}>{title}</Text>
      <Text style={[styles.text, { color: colors.mutedForeground }]}>{text}</Text>
      <View style={styles.dots}>
        {pages.map((_, x) => (
          <View
            key={x}
            style={[
              styles.dot,
              { backgroundColor: x === i ? colors.primary : colors.border },
              x === i && styles.activeDot,
            ]}
          />
        ))}
      </View>
      <Pressable
        style={[styles.button, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
        onPress={() => (isLast ? updateSettings({ onboardingDone: true }) : setI(i + 1))}
      >
        <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>
          {isLast ? 'Başlayalım' : 'Devam et'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 34 },
  logo: { width: 136, height: 136, borderRadius: 42, alignItems: 'center', justifyContent: 'center', marginBottom: 36 },
  title: { fontSize: 28, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5 },
  text: { fontSize: 16, textAlign: 'center', lineHeight: 24, marginTop: 12 },
  dots: { flexDirection: 'row', marginVertical: 32 },
  dot: { width: 8, height: 8, borderRadius: 4, margin: 4 },
  activeDot: { width: 22 },
  button: { paddingVertical: 16, width: '100%', alignItems: 'center' },
  buttonText: { fontWeight: '800', fontSize: 16 },
});
