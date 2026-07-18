import React from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '@/contexts/AppContext';
import { useColors } from '@/hooks/useColors';
import { Card, PageHeader, Pill } from '@/components/ui';

function Row({
  label,
  sublabel,
  value,
  onChange,
  colors,
}: {
  label: string;
  sublabel?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, marginRight: 12 }}>
        <Text style={{ fontSize: 15, color: colors.foreground }}>{label}</Text>
        {sublabel ? (
          <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 2, lineHeight: 16 }}>
            {sublabel}
          </Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.primary, false: colors.border }}
        thumbColor={Platform.OS === 'android' ? colors.card : undefined}
      />
    </View>
  );
}

export default function SettingsScreen() {
  const { data, updateSettings, resetData, reloadSamples } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const requestBackgroundLocation = async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Web desteklenmiyor',
        'Konum tabanlı hatırlatmalar yalnızca iOS ve Android cihazlarda çalışır.',
      );
      return;
    }

    // Step 1: foreground permission
    const fg = await Location.requestForegroundPermissionsAsync();
    if (!fg.granted) {
      Alert.alert(
        'Konum izni gerekli',
        'Konum tabanlı hatırlatmalar için önce ön plan konum iznini etkinleştir.',
      );
      updateSettings({ locationReminders: false, backgroundLocation: false });
      return;
    }

    // Step 2: background permission
    const bg = await Location.requestBackgroundPermissionsAsync();
    if (bg.granted) {
      updateSettings({ backgroundLocation: true });
      Alert.alert(
        'İzin verildi',
        'Arka plan konum erişimi aktif. Artık belirlediğin konumların yakınına girdiğinde bildirim alacaksın.',
      );
    } else {
      updateSettings({ backgroundLocation: false });
      Alert.alert(
        'Arka plan izni gerekli',
        'iOS ayarlardan "Her Zaman" seçeneğini etkinleştirmen gerekiyor. Şimdi yalnızca ön plan konum desteği aktif.',
      );
    }
  };

  const handleLocationRemindersToggle = async (v: boolean) => {
    updateSettings({ locationReminders: v });
    if (v && Platform.OS !== 'web') {
      await requestBackgroundLocation();
    }
  };

  const handleBackgroundLocationToggle = async (v: boolean) => {
    if (v) {
      await requestBackgroundLocation();
    } else {
      updateSettings({ backgroundLocation: false });
    }
  };

  const checkLocationPermission = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Konum erişimi', 'Web tarayıcısı konum iznini ihtiyaç olduğunda soracaktır.');
      return;
    }
    const fg = await Location.getForegroundPermissionsAsync();
    const bg = await Location.getBackgroundPermissionsAsync();
    const fgText = fg.granted ? '✅ Ön plan: Verildi' : '❌ Ön plan: Verilmedi';
    const bgText = bg.granted ? '✅ Arka plan: Verildi' : '❌ Arka plan: Verilmedi';
    Alert.alert('Konum İzni Durumu', `${fgText}\n${bgText}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 190 : 150, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader title="Ayarlar" subtitle="Uygulamayı kendine göre düzenle" />

        {/* Görünüm */}
        <Card style={styles.card}>
          <Text style={[styles.title, { color: colors.foreground }]}>Görünüm</Text>
          <View style={styles.pills}>
            {(['light', 'dark', 'system'] as const).map((x, i) => (
              <Pill
                key={x}
                label={['Açık', 'Koyu', 'Sistem'][i]}
                active={data.settings.theme === x}
                onPress={() => updateSettings({ theme: x })}
              />
            ))}
          </View>
        </Card>

        {/* Hatırlatmalar */}
        <Card style={styles.card}>
          <Text style={[styles.title, { color: colors.foreground }]}>Hatırlatmalar</Text>
          <Row
            label="Bildirimler"
            value={data.settings.notifications}
            onChange={(v) => updateSettings({ notifications: v })}
            colors={colors}
          />
          <Text style={[styles.note, { color: colors.mutedForeground }]}>
            Varsayılan erteleme: {data.settings.snoozeMinutes} dakika
          </Text>
          <View style={styles.pills}>
            {[10, 30, 60].map((x) => (
              <Pill
                key={x}
                label={`${x} dk`}
                active={data.settings.snoozeMinutes === x}
                onPress={() => updateSettings({ snoozeMinutes: x })}
              />
            ))}
          </View>
        </Card>

        {/* Görev görünümü */}
        <Card style={styles.card}>
          <Text style={[styles.title, { color: colors.foreground }]}>Görev görünümü</Text>
          <Row
            label="Tamamlanan görevleri göster"
            value={data.settings.showCompleted}
            onChange={(v) => updateSettings({ showCompleted: v })}
            colors={colors}
          />
          <Row
            label="Hafta pazartesi başlasın"
            value={data.settings.weekStartsMonday}
            onChange={(v) => updateSettings({ weekStartsMonday: v })}
            colors={colors}
          />
        </Card>

        {/* Konum tabanlı hatırlatmalar */}
        <Card style={styles.card}>
          <View style={styles.locationHeader}>
            <View style={[styles.locationIcon, { backgroundColor: colors.secondary }]}>
              <Ionicons name="location" size={18} color={colors.primary} />
            </View>
            <Text style={[styles.title, { color: colors.foreground, marginBottom: 0 }]}>
              Konum Hatırlatmaları
            </Text>
          </View>
          <Text style={[styles.note, { color: colors.mutedForeground, marginTop: 8 }]}>
            Belirlediğin konumların yakınına girdiğinde otomatik bildirim al. Pil tüketimini düşük tutmak için OS seviyesinde geofencing kullanılır.
          </Text>

          <Row
            label="Konum tabanlı hatırlatmaları etkinleştir"
            sublabel="Göreve konum ekleyebilmek için açık olmalı"
            value={data.settings.locationReminders}
            onChange={handleLocationRemindersToggle}
            colors={colors}
          />

          {data.settings.locationReminders && (
            <>
              <Row
                label="Arka plan konum takibi"
                sublabel="Uygulama kapalıyken de bildirim almak için gerekli"
                value={data.settings.backgroundLocation}
                onChange={handleBackgroundLocationToggle}
                colors={colors}
              />

              <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
                Varsayılan tetikleme mesafesi
              </Text>
              <View style={styles.pills}>
                {[50, 100, 200, 500, 1000].map((r) => (
                  <Pill
                    key={r}
                    label={r >= 1000 ? '1 km' : `${r} m`}
                    active={data.settings.defaultRadius === r}
                    onPress={() => updateSettings({ defaultRadius: r })}
                  />
                ))}
              </View>

              <Pressable
                onPress={() => router.push('/category-location' as any)}
                style={styles.linkBtn}
              >
                <Ionicons name="location-outline" size={15} color={colors.primary} />
                <Text style={[styles.link, { color: colors.primary }]}>
                  Kategori konumlarını ayarla
                </Text>
              </Pressable>

              <Pressable onPress={checkLocationPermission} style={styles.linkBtn}>
                <Ionicons name="shield-checkmark-outline" size={15} color={colors.primary} />
                <Text style={[styles.link, { color: colors.primary }]}>
                  Konum izinlerini kontrol et
                </Text>
              </Pressable>
            </>
          )}

          {Platform.OS === 'web' && (
            <Text style={[styles.note, { color: colors.mutedForeground, fontStyle: 'italic' }]}>
              Konum tabanlı hatırlatmalar yalnızca iOS ve Android'de desteklenir.
            </Text>
          )}
        </Card>

        {/* Veriler */}
        <Card style={styles.card}>
          <Text style={[styles.title, { color: colors.foreground }]}>Veriler</Text>
          <Pressable onPress={reloadSamples}>
            <Text style={[styles.link, { color: colors.primary }]}>Örnek verileri yeniden yükle</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              Alert.alert('Tüm veriler sıfırlansın mı?', 'Bu işlem geri alınamaz.', [
                { text: 'Vazgeç', style: 'cancel' },
                { text: 'Sıfırla', style: 'destructive', onPress: resetData },
              ])
            }
          >
            <Text style={[styles.link, { color: colors.destructive }]}>Tüm verileri sıfırla</Text>
          </Pressable>
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.title, { color: colors.foreground }]}>Akıllı Hatırlatıcı</Text>
          <Text style={[styles.note, { color: colors.mutedForeground }]}>Sürüm 1.2.0 • Mobil ve web uyumlu.</Text>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 20, marginBottom: 12 },
  title: { fontSize: 17, fontWeight: '800', marginBottom: 10 },
  pills: { flexDirection: 'row', marginTop: 8, flexWrap: 'wrap', gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  note: { lineHeight: 20, marginVertical: 6, fontSize: 13 },
  link: { fontWeight: '700', paddingVertical: 6, fontSize: 15 },
  locationHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  locationIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  sectionLabel: { fontSize: 13, fontWeight: '600', marginTop: 12, marginBottom: 4 },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10 },
});
