import React, { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '@/contexts/AppContext';
import { useColors } from '@/hooks/useColors';
import { Pill } from '@/components/ui';
import { LocationPicker } from '@/components/LocationPicker';
import { LocationReminder, RepeatType, TaskKind } from '@/types/app';
import { today } from '@/utils/date';

const repeatOptions: [RepeatType, string][] = [
  ['tek', 'Tek seferlik'],
  ['gunluk', 'Her gün'],
  ['hafta_ici', 'Hafta içi'],
  ['haftalik', 'Her hafta'],
  ['aylik', 'Her ay'],
  ['aralik', 'Belirli aralıkla'],
];

export default function NewTaskScreen() {
  const { data, addTask } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [kind, setKind] = useState<TaskKind>('standard');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(today());
  const [time, setTime] = useState('09:00');
  const [fee, setFee] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [lessonDuration, setLessonDuration] = useState('');
  const [categoryId, setCategoryId] = useState(data.categories[0]?.id || 'diger');
  const [priority, setPriority] = useState<'dusuk' | 'normal' | 'yuksek'>('normal');
  const [repeat, setRepeat] = useState<RepeatType>('tek');
  const [interval, setInterval] = useState('3');
  const [notification, setNotification] = useState(true);
  const [reminderMode, setReminderMode] = useState<'saat' | 'konum'>('saat');
  const [locationReminder, setLocationReminder] = useState<LocationReminder | null>(null);

  const inputStyle = [
    styles.input,
    { backgroundColor: colors.muted, color: colors.foreground, borderRadius: colors.radius },
  ];

  const save = () => {
    if (!title.trim()) {
      Alert.alert('Başlık gerekli', 'Lütfen görev için bir başlık yaz.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      Alert.alert('Tarih hatalı', 'Tarihi YYYY-AA-GG biçiminde gir.');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(time)) {
      Alert.alert('Saat hatalı', 'Saati SS:DD biçiminde gir.');
      return;
    }

    const hasLocation =
      reminderMode === 'konum' &&
      locationReminder !== null &&
      (locationReminder.latitude !== 0 || locationReminder.longitude !== 0);

    addTask({
      title: title.trim(),
      description,
      date,
      time,
      categoryId,
      priority,
      notification,
      reminderMode: notification ? reminderMode : 'saat',
      repeat: {
        type: repeat,
        interval: repeat === 'aralik' ? Math.max(1, Number(interval) || 1) : undefined,
      },
      subtasks: [],
      note: '',
      color: '#6366F1',
      icon: 'checkmark',
      kind,
      lessonFee: kind === 'private_lesson' ? Number(fee) || 0 : undefined,
      lessonDurationMinutes:
        kind === 'private_lesson' && lessonDuration.trim()
          ? Math.max(1, Number(lessonDuration) || 0) || undefined
          : undefined,
      teacherName:
        kind === 'private_lesson' && teacherName.trim() ? teacherName.trim() : undefined,
      locationReminder: hasLocation ? locationReminder : undefined,
    });
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Yeni görev</Text>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="close" size={26} color={colors.foreground} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }} automaticallyAdjustKeyboardInsets>
        <View style={styles.pills}>
          <Pill
            label="Standart görev"
            active={kind === 'standard'}
            onPress={() => setKind('standard')}
          />
          <Pill
            label="Özel ders"
            active={kind === 'private_lesson'}
            onPress={() => setKind('private_lesson')}
          />
        </View>

        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder={kind === 'private_lesson' ? 'Ders adı' : 'Görev başlığı'}
          placeholderTextColor={colors.mutedForeground}
          style={inputStyle}
        />
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Açıklama (opsiyonel)"
          placeholderTextColor={colors.mutedForeground}
          style={[inputStyle, { marginTop: 12, minHeight: 70 }]}
          multiline
        />

        <View style={styles.row2}>
          <TextInput
            value={date}
            onChangeText={setDate}
            placeholder="YYYY-AA-GG"
            placeholderTextColor={colors.mutedForeground}
            style={[inputStyle, { flex: 1, marginRight: 8 }]}
          />
          <TextInput
            value={time}
            onChangeText={setTime}
            placeholder="SS:DD"
            placeholderTextColor={colors.mutedForeground}
            style={[inputStyle, { flex: 1 }]}
          />
        </View>

        {kind === 'private_lesson' ? (
          <>
            <TextInput
              value={teacherName}
              onChangeText={setTeacherName}
              placeholder="Öğretmen adı (opsiyonel)"
              placeholderTextColor={colors.mutedForeground}
              style={[inputStyle, { marginTop: 12 }]}
            />
            <View style={styles.row2}>
              <TextInput
                value={fee}
                onChangeText={setFee}
                placeholder="Ücret (₺)"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
                style={[inputStyle, { flex: 1, marginRight: 8, marginTop: 0 }]}
              />
              <TextInput
                value={lessonDuration}
                onChangeText={setLessonDuration}
                placeholder="Süre (dk)"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
                style={[inputStyle, { flex: 1, marginTop: 0 }]}
              />
            </View>
          </>
        ) : (
          <>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Kategori</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {data.categories.map((c) => (
                <Pill
                  key={c.id}
                  label={c.name}
                  active={categoryId === c.id}
                  onPress={() => setCategoryId(c.id)}
                />
              ))}
            </ScrollView>
          </>
        )}

        <Text style={[styles.label, { color: colors.mutedForeground }]}>Öncelik</Text>
        <View style={styles.pills}>
          {(['dusuk', 'normal', 'yuksek'] as const).map((p, i) => (
            <Pill
              key={p}
              label={['Düşük', 'Normal', 'Yüksek'][i]}
              active={priority === p}
              onPress={() => setPriority(p)}
            />
          ))}
        </View>

        <Text style={[styles.label, { color: colors.mutedForeground }]}>Tekrar</Text>
        <View style={[styles.pills, { flexWrap: 'wrap' }]}>
          {repeatOptions.map(([r, l]) => (
            <Pill key={r} label={l} active={repeat === r} onPress={() => setRepeat(r)} />
          ))}
        </View>
        {repeat === 'aralik' && (
          <TextInput
            value={interval}
            onChangeText={setInterval}
            placeholder="Kaç günde bir?"
            keyboardType="numeric"
            placeholderTextColor={colors.mutedForeground}
            style={[inputStyle, { marginTop: 10 }]}
          />
        )}

        <View style={[styles.notifyRow, { marginTop: 18 }]}>
          <Text style={{ color: colors.foreground, fontSize: 15 }}>Bildirim</Text>
          <Switch
            value={notification}
            onValueChange={(v) => {
              setNotification(v);
              if (!v) setReminderMode('saat');
            }}
            trackColor={{ true: colors.primary, false: colors.border }}
          />
        </View>

        {notification && (
          <>
            <Text style={[styles.label, { color: colors.mutedForeground, marginTop: 14 }]}>
              Bildirim türü
            </Text>
            <View style={styles.pills}>
              <Pill
                label="Saate göre"
                active={reminderMode === 'saat'}
                onPress={() => setReminderMode('saat')}
              />
              {Platform.OS !== 'web' && data.settings.locationReminders && (
                <Pill
                  label="Konuma göre"
                  active={reminderMode === 'konum'}
                  onPress={() => setReminderMode('konum')}
                />
              )}
            </View>

            {reminderMode === 'konum' && (
              <>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                {(() => {
                  const cat = data.categories.find((c) => c.id === categoryId);
                  return cat?.locationReminder ? (
                    <Pressable
                      onPress={() => setLocationReminder(cat.locationReminder!)}
                      style={[
                        styles.catLocBtn,
                        { backgroundColor: colors.muted, borderRadius: colors.radius },
                      ]}
                    >
                      <Ionicons name="location" size={16} color={colors.primary} />
                      <Text style={{ color: colors.primary, fontSize: 14, marginLeft: 6 }}>
                        {cat.name} konumunu kullan
                        {cat.locationReminder.address ? ` — ${cat.locationReminder.address}` : ''}
                      </Text>
                    </Pressable>
                  ) : null;
                })()}
                <LocationPicker
                  value={locationReminder}
                  onChange={setLocationReminder}
                  defaultRadius={data.settings.defaultRadius}
                />
              </>
            )}
          </>
        )}

        <Pressable
          onPress={save}
          style={[styles.save, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
        >
          <Text style={{ color: colors.primaryForeground, fontWeight: '800', fontSize: 16 }}>
            Görevi kaydet
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerTitle: { fontSize: 22, fontWeight: '800' },
  pills: { flexDirection: 'row', marginBottom: 14 },
  input: { paddingHorizontal: 15, paddingVertical: 13, fontSize: 15 },
  row2: { flexDirection: 'row', marginTop: 12 },
  label: { fontSize: 13, fontWeight: '600', marginTop: 6, marginBottom: 10 },
  notifyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  divider: { height: 1, marginTop: 20, marginBottom: 4 },
  catLocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 10,
  },
  save: { marginTop: 26, paddingVertical: 17, alignItems: 'center' },
});
