import React from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { useApp } from '@/contexts/AppContext';
import { useColors } from '@/hooks/useColors';
import { Card, PageHeader, Pill } from '@/components/ui';

function Row({ label, value, onChange, colors }: { label: string; value: boolean; onChange: (v: boolean) => void; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={styles.row}>
      <Text style={{ fontSize: 15, color: colors.foreground }}>{label}</Text>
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

  const askLocation = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Konum erişimi', 'Web tarayıcısı konum iznini ihtiyaç olduğunda soracaktır.');
      return;
    }
    const p = await Location.requestForegroundPermissionsAsync();
    Alert.alert('Konum izni', p.granted ? 'Konum erişimi açık.' : 'Konum izni verilmedi.');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 190 : 150, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader title="Ayarlar" subtitle="Uygulamayı kendine göre düzenle" />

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

        <Card style={styles.card}>
          <Text style={[styles.title, { color: colors.foreground }]}>Konuma göre hatırlatmalar</Text>
          <Text style={[styles.note, { color: colors.mutedForeground }]}>
            Web tarayıcılarında arka planda konum hatırlatmaları platform tarafından kısıtlanabilir.
          </Text>
          <Pressable onPress={askLocation}>
            <Text style={[styles.link, { color: colors.primary }]}>Konum iznini kontrol et</Text>
          </Pressable>
        </Card>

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
          <Text style={[styles.note, { color: colors.mutedForeground }]}>Sürüm 1.1.0 • Mobil ve web uyumlu.</Text>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 20, marginBottom: 12 },
  title: { fontSize: 17, fontWeight: '800', marginBottom: 10 },
  pills: { flexDirection: 'row', marginTop: 8, flexWrap: 'wrap' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  note: { lineHeight: 20, marginVertical: 6, fontSize: 13 },
  link: { fontWeight: '700', paddingVertical: 10, fontSize: 15 },
});
