/**
 * Category Location Screen
 * Set a fixed geofence location for each category.
 * The user should physically be at the target location when they tap "Şu Anki Konumu Kaydet".
 */
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { useColors } from '@/hooks/useColors';
import { Card, PageHeader, Pill } from '@/components/ui';

const RADIUS_OPTIONS = [5, 10, 25, 50, 100, 200, 500, 1000] as const;

export default function CategoryLocationScreen() {
  const { data, updateCategory } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [selectedRadius, setSelectedRadius] = useState<number>(200);

  const handleSetLocation = async (categoryId: string, categoryName: string) => {
    if (Platform.OS === 'web') {
      Alert.alert('Desteklenmiyor', 'Konum tabanlı hatırlatmalar yalnızca iOS ve Android\'de çalışır.');
      return;
    }

    // Request foreground permission if not granted.
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Konum izni gerekli',
        'Konumunu belirleyebilmek için konum iznine ihtiyaç var.',
      );
      return;
    }

    setLoadingId(categoryId);
    try {
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      // Try to get a human-readable address.
      let address: string | undefined;
      try {
        const results = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
        if (results.length > 0) {
          const r = results[0];
          address = [r.street, r.district, r.city].filter(Boolean).join(', ');
        }
      } catch {
        // Reverse geocode failure is non-fatal.
      }

      Alert.alert(
        `📍 ${categoryName} konumu`,
        `${address ?? `${loc.coords.latitude.toFixed(5)}, ${loc.coords.longitude.toFixed(5)}`}\n\nBu konumu "${categoryName}" kategorisi için kaydetmek istiyor musun?`,
        [
          { text: 'İptal', style: 'cancel' },
          {
            text: 'Kaydet',
            onPress: () =>
              updateCategory(categoryId, {
                locationReminder: {
                  latitude: loc.coords.latitude,
                  longitude: loc.coords.longitude,
                  radius: selectedRadius,
                  address,
                },
              }),
          },
        ],
      );
    } catch {
      Alert.alert('Hata', 'Konum alınamadı. GPS\'in açık olduğundan emin ol.');
    } finally {
      setLoadingId(null);
    }
  };

  const handleRemoveLocation = (categoryId: string, categoryName: string) => {
    Alert.alert(
      `"${categoryName}" konumunu kaldır`,
      'Bu kategori için kayıtlı konum silinecek.',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Kaldır',
          style: 'destructive',
          onPress: () => updateCategory(categoryId, { locationReminder: undefined }),
        },
      ],
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 60, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with back button */}
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
            <Ionicons name="chevron-back" size={24} color={colors.primary} />
          </Pressable>
          <PageHeader
            title="Kategori Konumları"
            subtitle="Bir konuma vardığında o kategorideki görevleri hatırlatır"
          />
        </View>

        {/* Radius picker */}
        <Card style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>
            Tetikleme mesafesi
          </Text>
          <Text style={[styles.note, { color: colors.mutedForeground }]}>
            Konuma bu kadar yaklaştığında bildirim gelir.
          </Text>
          <View style={styles.pills}>
            {RADIUS_OPTIONS.map((r) => (
              <Pill
                key={r}
                label={r >= 1000 ? '1 km' : `${r} m`}
                active={selectedRadius === r}
                onPress={() => setSelectedRadius(r)}
              />
            ))}
          </View>
        </Card>

        {/* How it works info box */}
        <Card style={[styles.card, { backgroundColor: colors.secondary }]}>
          <View style={styles.infoRow}>
            <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
            <Text style={[styles.infoText, { color: colors.foreground }]}>
              Konumu kaydetmek için fiziksel olarak o yerde bulunman gerekiyor. Marketteyken
              marketi, eczanedeyken eczaneyi kaydet. Her kategori için sadece{' '}
              <Text style={{ fontWeight: '700' }}>bir kez</Text> yapılır.
            </Text>
          </View>
        </Card>

        {/* Category list */}
        {data.categories.map((cat) => {
          const hasLocation = !!cat.locationReminder;
          const isLoading = loadingId === cat.id;
          return (
            <Card key={cat.id} style={styles.card}>
              <View style={styles.catRow}>
                {/* Icon */}
                <View
                  style={[
                    styles.iconWrap,
                    { backgroundColor: cat.color + '22', borderColor: cat.color + '44' },
                  ]}
                >
                  <Ionicons name={cat.icon as any} size={20} color={cat.color} />
                </View>

                {/* Name + location info */}
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: colors.foreground }}>
                    {cat.name}
                  </Text>
                  {hasLocation ? (
                    <Text
                      style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 2 }}
                      numberOfLines={1}
                    >
                      📍{' '}
                      {cat.locationReminder!.address ??
                        `${cat.locationReminder!.latitude.toFixed(4)}, ${cat.locationReminder!.longitude.toFixed(4)}`}
                      {' · '}
                      {cat.locationReminder!.radius >= 1000
                        ? '1 km'
                        : `${cat.locationReminder!.radius} m`}
                    </Text>
                  ) : (
                    <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 2 }}>
                      Konum ayarlanmamış
                    </Text>
                  )}
                </View>

                {/* Action buttons */}
                <View style={styles.actions}>
                  {isLoading ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : hasLocation ? (
                    <>
                      <Pressable
                        onPress={() => handleSetLocation(cat.id, cat.name)}
                        style={[styles.actionBtn, { backgroundColor: colors.primary + '22' }]}
                        hitSlop={6}
                      >
                        <Ionicons name="refresh-outline" size={16} color={colors.primary} />
                      </Pressable>
                      <Pressable
                        onPress={() => handleRemoveLocation(cat.id, cat.name)}
                        style={[styles.actionBtn, { backgroundColor: colors.destructive + '22' }]}
                        hitSlop={6}
                      >
                        <Ionicons name="trash-outline" size={16} color={colors.destructive} />
                      </Pressable>
                    </>
                  ) : (
                    <Pressable
                      onPress={() => handleSetLocation(cat.id, cat.name)}
                      style={[styles.setBtn, { backgroundColor: colors.primary }]}
                    >
                      <Ionicons name="location-outline" size={14} color={colors.primaryForeground} />
                      <Text style={{ color: colors.primaryForeground, fontSize: 13, fontWeight: '700' }}>
                        Konumu Ayarla
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            </Card>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'flex-start' },
  backBtn: { paddingTop: 16, paddingLeft: 16 },
  card: { marginHorizontal: 16, marginBottom: 10 },
  cardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 6 },
  note: { fontSize: 13, lineHeight: 18, marginBottom: 8 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  infoRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  infoText: { flex: 1, fontSize: 13, lineHeight: 18 },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  actionBtn: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  setBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
});
