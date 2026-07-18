import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

import { useColors } from '@/hooks/useColors';
import { LocationReminder } from '@/types/app';
import { Pill } from '@/components/ui';

interface Props {
  value: LocationReminder | null;
  onChange: (loc: LocationReminder | null) => void;
  defaultRadius: number;
}

const RADIUS_OPTIONS = [5, 10, 25, 50, 100, 200, 500, 1000];

export function LocationPicker({ value, onChange, defaultRadius }: Props) {
  const colors = useColors();
  const [enabled, setEnabled] = useState(!!value);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(false);

  const inputStyle = {
    backgroundColor: colors.muted,
    color: colors.foreground,
    borderRadius: colors.radius / 2,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  };

  const toggle = () => {
    if (enabled) {
      setEnabled(false);
      onChange(null);
    } else {
      setEnabled(true);
      if (!value) {
        onChange({
          latitude: 0,
          longitude: 0,
          radius: defaultRadius,
          address: '',
        });
      }
    }
  };

  const useCurrentLocation = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Web desteklenmiyor', 'Konum tabanlı hatırlatmalar yalnızca mobil cihazlarda çalışır.');
      return;
    }
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('İzin gerekli', 'Konum izni verilmedi. Lütfen uygulama ayarlarından konum iznini etkinleştir.');
        setLoading(false);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const [geo] = await Location.reverseGeocodeAsync({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
      const address = geo
        ? [geo.name, geo.street, geo.district, geo.city].filter(Boolean).join(', ')
        : `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`;

      onChange({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        radius: value?.radius ?? defaultRadius,
        address,
      });
    } catch {
      Alert.alert('Hata', 'Mevcut konum alınamadı. Lütfen tekrar dene.');
    } finally {
      setLoading(false);
    }
  };

  const searchAddress = async () => {
    if (!searchText.trim()) return;
    if (Platform.OS === 'web') {
      Alert.alert('Web desteklenmiyor', 'Konum tabanlı hatırlatmalar yalnızca mobil cihazlarda çalışır.');
      return;
    }
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('İzin gerekli', 'Adres araması için konum izni gereklidir.');
        setLoading(false);
        return;
      }
      const results = await Location.geocodeAsync(searchText.trim());
      if (!results.length) {
        Alert.alert('Bulunamadı', 'Arama sonucu bulunamadı. Farklı bir adres dene.');
        setLoading(false);
        return;
      }
      const { latitude, longitude } = results[0];
      const [geo] = await Location.reverseGeocodeAsync({ latitude, longitude });
      const address = geo
        ? [geo.name, geo.street, geo.district, geo.city].filter(Boolean).join(', ')
        : searchText.trim();

      onChange({
        latitude,
        longitude,
        radius: value?.radius ?? defaultRadius,
        address,
      });
      setSearchText('');
    } catch {
      Alert.alert('Hata', 'Adres aranamadı. İnternet bağlantını kontrol et.');
    } finally {
      setLoading(false);
    }
  };

  const setRadius = (r: number) => {
    if (!value) return;
    onChange({ ...value, radius: r });
  };

  const hasCoords = value && (value.latitude !== 0 || value.longitude !== 0);

  return (
    <View style={styles.container}>
      {/* Header toggle */}
      <Pressable onPress={toggle} style={styles.toggleRow}>
        <View style={styles.toggleLeft}>
          <View style={[styles.iconBox, { backgroundColor: enabled ? colors.primary : colors.muted }]}>
            <Ionicons name="location" size={16} color={enabled ? colors.primaryForeground : colors.mutedForeground} />
          </View>
          <Text style={{ color: colors.foreground, fontSize: 15, fontWeight: '600' }}>
            Konum hatırlatması
          </Text>
        </View>
        <View style={[
          styles.toggleBadge,
          { backgroundColor: enabled ? colors.primary : colors.border }
        ]}>
          <Text style={{ color: enabled ? colors.primaryForeground : colors.mutedForeground, fontSize: 12, fontWeight: '700' }}>
            {enabled ? 'Açık' : 'Kapalı'}
          </Text>
        </View>
      </Pressable>

      {enabled && (
        <View style={{ marginTop: 12 }}>
          {/* Current location button */}
          <Pressable
            onPress={useCurrentLocation}
            disabled={loading}
            style={({ pressed }) => [
              styles.locationBtn,
              {
                backgroundColor: colors.secondary,
                borderRadius: colors.radius / 2,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="navigate-circle" size={18} color={colors.primary} />
            )}
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 14, marginLeft: 8 }}>
              Mevcut konumumu kullan
            </Text>
          </Pressable>

          {/* Address search */}
          <View style={styles.searchRow}>
            <TextInput
              value={searchText}
              onChangeText={setSearchText}
              placeholder="Adres veya yer ara…"
              placeholderTextColor={colors.mutedForeground}
              style={[inputStyle, { flex: 1, marginRight: 8 }]}
              returnKeyType="search"
              onSubmitEditing={searchAddress}
              editable={!loading}
            />
            <Pressable
              onPress={searchAddress}
              disabled={loading || !searchText.trim()}
              style={({ pressed }) => [
                styles.searchBtn,
                {
                  backgroundColor: colors.primary,
                  borderRadius: colors.radius / 2,
                  opacity: pressed || !searchText.trim() ? 0.6 : 1,
                },
              ]}
            >
              <Ionicons name="search" size={18} color={colors.primaryForeground} />
            </Pressable>
          </View>

          {/* Selected location display */}
          {hasCoords && (
            <View style={[styles.locationCard, { backgroundColor: colors.muted, borderRadius: colors.radius / 2 }]}>
              <View style={styles.locationCardRow}>
                <Ionicons name="pin" size={16} color={colors.primary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={{ color: colors.foreground, fontSize: 14, fontWeight: '600' }} numberOfLines={2}>
                    {value.address || 'Konum seçildi'}
                  </Text>
                  <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 2 }}>
                    {value.latitude.toFixed(5)}, {value.longitude.toFixed(5)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => onChange({ latitude: 0, longitude: 0, radius: value.radius, address: '' })}
                  hitSlop={10}
                >
                  <Ionicons name="close-circle" size={20} color={colors.mutedForeground} />
                </Pressable>
              </View>
            </View>
          )}

          {/* Radius selector */}
          {hasCoords && (
            <View style={{ marginTop: 12 }}>
              <Text style={{ color: colors.mutedForeground, fontSize: 13, fontWeight: '600', marginBottom: 8 }}>
                Tetikleme yarıçapı
              </Text>
              <View style={styles.radii}>
                {RADIUS_OPTIONS.map((r) => (
                  <Pill
                    key={r}
                    label={r >= 1000 ? '1 km' : `${r} m`}
                    active={value.radius === r}
                    onPress={() => setRadius(r)}
                  />
                ))}
              </View>
            </View>
          )}

          {!hasCoords && (
            <Text style={{ color: colors.mutedForeground, fontSize: 13, marginTop: 8, lineHeight: 18 }}>
              Mevcut konumunu kullan veya bir adres ara. Seçilen konumun yakınına girdiğinde bildirim alırsın.
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 18,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginBottom: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchBtn: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationCard: {
    marginTop: 10,
    padding: 12,
  },
  locationCardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  radii: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
});
