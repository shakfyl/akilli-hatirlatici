import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { Feather } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { router, Tabs } from 'expo-router';
import { Icon, Label, NativeTabs } from 'expo-router/unstable-native-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function Fab() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Pressable
      accessibilityLabel="Yeni görev ekle"
      onPress={() => router.push('/new-task')}
      style={({ pressed }) => [
        styles.fab,
        {
          backgroundColor: colors.primary,
          bottom: (Platform.OS === 'web' ? 34 : insets.bottom) + 58,
          transform: [{ scale: pressed ? 0.94 : 1 }],
        },
      ]}
    >
      <Feather name="plus" size={28} color={colors.primaryForeground} />
    </Pressable>
  );
}

function NativeTabLayout() {
  return (
    <View style={{ flex: 1 }}>
      <NativeTabs>
        <NativeTabs.Trigger name="index">
          <Icon sf={{ default: 'house', selected: 'house.fill' }} />
          <Label>Ana</Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="calendar">
          <Icon sf={{ default: 'calendar', selected: 'calendar' }} />
          <Label>Takvim</Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="lists">
          <Icon sf={{ default: 'cart', selected: 'cart.fill' }} />
          <Label>Listeler</Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="payments">
          <Icon sf={{ default: 'creditcard', selected: 'creditcard.fill' }} />
          <Label>Ödemeler</Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="timer">
          <Icon sf={{ default: 'stopwatch', selected: 'stopwatch.fill' }} />
          <Label>Sayaç</Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="stats">
          <Icon sf={{ default: 'chart.bar', selected: 'chart.bar.fill' }} />
          <Label>İstatistik</Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="settings">
          <Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} />
          <Label>Ayarlar</Label>
        </NativeTabs.Trigger>
      </NativeTabs>
      <Fab />
    </View>
  );
}

function ClassicTabLayout() {
  const colors = useColors();
  const isIOS = Platform.OS === 'ios';
  const isWeb = Platform.OS === 'web';

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.mutedForeground,
          tabBarStyle: {
            position: 'absolute',
            height: isWeb ? 84 : 78,
            paddingTop: 8,
            paddingBottom: isWeb ? 30 : 14,
            backgroundColor: isIOS ? 'transparent' : colors.card,
            borderTopWidth: isWeb ? 1 : 0,
            borderTopColor: colors.border,
            elevation: 0,
          },
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
          tabBarBackground: () =>
            isIOS ? (
              <BlurView
                intensity={90}
                tint="default"
                style={StyleSheet.absoluteFill}
              />
            ) : null,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Ana',
            tabBarIcon: ({ color, size }) => <Feather name="home" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="calendar"
          options={{
            title: 'Takvim',
            tabBarIcon: ({ color, size }) => <Feather name="calendar" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="lists"
          options={{
            title: 'Listeler',
            tabBarIcon: ({ color, size }) => <Feather name="shopping-bag" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="payments"
          options={{
            title: 'Ödemeler',
            tabBarIcon: ({ color, size }) => <Feather name="credit-card" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="timer"
          options={{
            title: 'Sayaç',
            tabBarIcon: ({ color, size }) => <Feather name="clock" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="stats"
          options={{
            title: 'İstatistik',
            tabBarIcon: ({ color, size }) => <Feather name="bar-chart-2" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Ayarlar',
            tabBarIcon: ({ color, size }) => <Feather name="settings" size={size} color={color} />,
          }}
        />
      </Tabs>
      <Fab />
    </View>
  );
}

export default function TabLayout() {
  if (isLiquidGlassAvailable()) {
    return <NativeTabLayout />;
  }
  return <ClassicTabLayout />;
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    alignSelf: 'center',
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
});
