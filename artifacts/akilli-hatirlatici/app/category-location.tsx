/**
 * Category Location Screen
 * Set a fixed geofence location for each category via address search or GPS.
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
  TextInput,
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
  const { data, updateCategory, updateSettings } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  /** Which category is currently being edited (expanded) */
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [searching, setSearching] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [selectedRadius, setSelectedRadius] = useState<number>(data.settings.defaultRadius);

  /** Pending location before the user hits "Kaydet" */
  const [pending, setPending] = useState<{
    latitude: number;
    longitude: number;
    address?: string;
  } | null>(null);

  const openEdit = (catId: string) => {
    setEditingId(catId);
    setSearchText('');
    setPending(null);
  };

  const closeEdit = () => {
    setEditingId(null);
    setSearchText('');
    setPending(null);
  };

  /** Forward geocode typed address */
  const handleSearch = async () => {
    if (!searchText.trim()) return;
    setSearching(true);
    try {
      const results = await Location.geocodeAsync(searchText.trim());
      if (!results.length) {
        Alert.alert('Bulunamadı', 'Bu adresi bulamadım. Farklı bir şey dene.');
        return;
      }
      const { latitude, longitude } = results[0];
      // Reverse geocode for a clean label
      let address: string | undefined;
      try {
        const rev = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (rev.length > 0) {
          const r = rev[0];
          address = [r.street, r.district, r.city].filter(Boolean).join(', ');
        }
      } catch {
        address = searchText.trim();
      }
      setPending({ latitude, longitude, address });
    } catch {
      Alert.alert('Hata', 'Adres aranamadı. İnternet bağlantını kontrol et.');
    } finally {
      setSearching(false);
    }
  };

  /** Use current GPS position */
  const handleGPS = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Desteklenmiyor', 'Konum yalnızca iOS ve Android\'de çalışır.');
      return;
    }
    setGpsLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('İzin gerekli', 'Konum iznine ihtiyaç var.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { latitude, longitude } = loc.coords;
      let address: string | undefined;
      try {
        const rev = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (rev.length > 0) {
          const r = rev[0];
          address = [r.street, r.district, r.city].filter(Boolean).join(', ');
        }
      } catch {
        // Non-fatal
      }
      setPending({ latitude, longitude, address });
    } catch {
      Alert.alert('Hata', 'Konum alınamadı. Expo Go\'da bu özellik çalışmaz; geliştirme derlemesi gerekir.');
    } finally {
      setGpsLoading(false);
    }
  };

  const handleSave = (catId: string) => {
    if (!pending) return;
    updateCategory(catId, {
      locationReminder: {
        latitude: pending.latitude,
        longitude: pending.longitude,
        radius: selectedRadius,
        address: pending.address,
      },
    });
    closeEdit();
  };

  const handleRemove = (catId: string, catName: string) => {
    Alert.alert(
      `"${catName}" konumunu kaldır`,
      'Bu kategori için kayıtlı konum silinecek.',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Kaldır',
          style: 'destructive',
          onPress: () => updateCategory(catId, { locationReminder: undefined }),
        },
      ],
    );
  };

  const inputStyle = {
    flex: 1,
    backgroundColor: colors.background,
    color: colors.foreground,
    borderRadius: colors.radius / 2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    borderWidth: 1,
    borderColor: colors.border,
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 60, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
            <Ionicons name="chevron-back" size={24} color={colors.primary} />
          </Pressable>
          <PageHeader
            title="Kategori Konumları"
            subtitle="Konuma girince o kategorideki görevleri hatırlatır"
          />
        </View>

        {/* Radius picker */}
        <Card style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Tetikleme mesafesi</Text>
          <View style={styles.pills}>
            {RADIUS_OPTIONS.map((r) => (
              <Pill
                key={r}
                label={r >= 1000 ? '1 km' : `${r} m`}
                active={selectedRadius === r}
                onPress={() => { setSelectedRadius(r); updateSettings({ defaultRadius: r }); }}
              />
            ))}
          </View>
        </Card>

        {/* Category list */}
        {data.categories.map((cat) => {
          const hasLocation = !!cat.locationReminder;
          const isEditing = editingId === cat.id;

          return (
            <Card key={cat.id} style={styles.card}>
              {/* Category row */}
              <View style={styles.catRow}>
                <View
                  style={[
                    styles.iconWrap,
                    { backgroundColor: cat.color + '22', borderColor: cat.color + '44' },
                  ]}
                >
                  <Ionicons name={cat.icon as any} size={20} color={cat.color} />
                </View>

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

                <View style={styles.actions}>
                  {hasLocation && !isEditing ? (
                    <>
                      <Pressable
                        onPress={() => openEdit(cat.id)}
                        style={[styles.actionBtn, { backgroundColor: colors.primary + '22' }]}
                        hitSlop={6}
                      >
                        <Ionicons name="pencil-outline" size={16} color={colors.primary} />
                      </Pressable>
                      <Pressable
                        onPress={() => handleRemove(cat.id, cat.name)}
                        style={[styles.actionBtn, { backgroundColor: colors.destructive + '22' }]}
                        hitSlop={6}
                      >
                        <Ionicons name="trash-outline" size={16} color={colors.destructive} />
                      </Pressable>
                    </>
                  ) : !isEditing ? (
                    <Pressable
                      onPress={() => openEdit(cat.id)}
                      style={[styles.setBtn, { backgroundColor: colors.primary }]}
                    >
                      <Ionicons name="location-outline" size={14} color={colors.primaryForeground} />
                      <Text style={{ color: colors.primaryForeground, fontSize: 13, fontWeight: '700' }}>
                        Konum Ekle
                      </Text>
                    </Pressable>
                  ) : (
                    <Pressable onPress={closeEdit} hitSlop={8}>
                      <Ionicons name="close" size={20} color={colors.mutedForeground} />
                    </Pressable>
                  )}
                </View>
              </View>

              {/* Inline editor */}
              {isEditing && (
                <View style={[styles.editor, { borderTopColor: colors.border }]}>
                  {/* Address search */}
                  <View style={styles.searchRow}>
                    <TextInput
                      value={searchText}
                      onChangeText={setSearchText}
                      placeholder="Adres veya yer adı yaz..."
                      placeholderTextColor={colors.mutedForeground}
                      style={inputStyle}
                      onSubmitEditing={handleSearch}
                      returnKeyType="search"
                    />
                    <Pressable
                      onPress={handleSearch}
                      disabled={searching || !searchText.trim()}
                      style={[
                        styles.searchBtn,
                        { backgroundColor: colors.primary, opacity: searching || !searchText.trim() ? 0.5 : 1 },
                      ]}
                    >
                      {searching ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Ionicons name="search" size={18} color="#fff" />
                      )}
                    </Pressable>
                  </View>

                  {/* GPS option */}
                  <Pressable
                    onPress={handleGPS}
                    disabled={gpsLoading}
                    style={[styles.gpsBtn, { borderColor: colors.border }]}
                  >
                    {gpsLoading ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <Ionicons name="navigate-outline" size={16} color={colors.primary} />
                    )}
                    <Text style={{ color: colors.primary, fontSize: 13, marginLeft: 6 }}>
                      Şu anki konumumu kullan
                    </Text>
                  </Pressable>

                  {/* Pending location preview */}
                  {pending && (
                    <View style={[styles.pendingBox, { backgroundColor: colors.muted }]}>
                      <Ionicons name="location" size={16} color={colors.primary} />
                      <Text style={{ flex: 1, color: colors.foreground, fontSize: 13, marginLeft: 8 }}>
                        {pending.address ?? `${pending.latitude.toFixed(5)}, ${pending.longitude.toFixed(5)}`}
                      </Text>
                    </View>
                  )}

                  {/* Save button */}
                  <Pressable
                    onPress={() => handleSave(cat.id)}
                    disabled={!pending}
                    style={[
                      styles.saveBtn,
                      { backgroundColor: colors.primary, opacity: pending ? 1 : 0.4 },
                    ]}
                  >
                    <Text style={{ color: colors.primaryForeground, fontWeight: '700', fontSize: 14 }}>
                      Kaydet
                    </Text>
                  </Pressable>
                </View>
              )}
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
  cardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 8 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: {
    width: 40, height: 40, borderRadius: 12, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  actions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  actionBtn: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  setBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10,
  },
  editor: { marginTop: 14, paddingTop: 14, borderTopWidth: 1, gap: 10 },
  searchRow: { flexDirection: 'row', gap: 8 },
  searchBtn: {
    width: 42, height: 42, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  gpsBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10, paddingHorizontal: 12,
    borderRadius: 10, borderWidth: 1,
  },
  pendingBox: {
    flexDirection: 'row', alignItems: 'center',
    padding: 10, borderRadius: 10,
  },
  saveBtn: {
    paddingVertical: 12, alignItems: 'center', borderRadius: 10,
  },
});
