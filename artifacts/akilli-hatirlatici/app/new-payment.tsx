import React, { useState } from 'react';
import {
  Alert,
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
import {
  PAYMENT_CATEGORY_LABELS,
  PaymentCategory,
  RepeatType,
} from '@/types/app';
import { today } from '@/utils/date';

const CATEGORIES = Object.keys(PAYMENT_CATEGORY_LABELS) as PaymentCategory[];

const repeatOptions: [RepeatType, string][] = [
  ['tek', 'Tek seferlik'],
  ['haftalik', 'Her hafta'],
  ['aylik', 'Her ay'],
  ['yillik', 'Her yıl'],
];

export default function NewPaymentScreen() {
  const { addPayment } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PaymentCategory>('fatura');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(today());
  const [dueTime, setDueTime] = useState('09:00');
  const [description, setDescription] = useState('');
  const [repeat, setRepeat] = useState<RepeatType>('tek');
  const [notification, setNotification] = useState(true);

  const inputStyle = [
    styles.input,
    { backgroundColor: colors.muted, color: colors.foreground, borderRadius: colors.radius },
  ];

  const save = () => {
    if (!title.trim()) {
      Alert.alert('Başlık gerekli', 'Lütfen ödeme için bir başlık yaz.');
      return;
    }
    const amt = parseFloat(amount.replace(',', '.'));
    if (isNaN(amt) || amt <= 0) {
      Alert.alert('Tutar hatalı', 'Lütfen geçerli bir tutar gir.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      Alert.alert('Tarih hatalı', 'Tarihi YYYY-AA-GG biçiminde gir.');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(dueTime)) {
      Alert.alert('Saat hatalı', 'Saati SS:DD biçiminde gir.');
      return;
    }
    addPayment({
      title: title.trim(),
      category,
      amount: amt,
      dueDate,
      dueTime,
      description,
      repeat: { type: repeat },
      notification,
    });
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Yeni ödeme</Text>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="close" size={26} color={colors.foreground} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Ödeme başlığı"
          placeholderTextColor={colors.mutedForeground}
          style={inputStyle}
        />

        <Text style={[styles.label, { color: colors.mutedForeground }]}>Kategori</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
          <View style={styles.pillRow}>
            {CATEGORIES.map((c) => (
              <Pill
                key={c}
                label={PAYMENT_CATEGORY_LABELS[c]}
                active={category === c}
                onPress={() => setCategory(c)}
              />
            ))}
          </View>
        </ScrollView>

        <TextInput
          value={amount}
          onChangeText={setAmount}
          placeholder="Tutar (₺)"
          placeholderTextColor={colors.mutedForeground}
          keyboardType="decimal-pad"
          style={[inputStyle, { marginTop: 12 }]}
        />

        <View style={styles.row2}>
          <TextInput
            value={dueDate}
            onChangeText={setDueDate}
            placeholder="YYYY-AA-GG"
            placeholderTextColor={colors.mutedForeground}
            style={[inputStyle, { flex: 1, marginRight: 8 }]}
          />
          <TextInput
            value={dueTime}
            onChangeText={setDueTime}
            placeholder="SS:DD"
            placeholderTextColor={colors.mutedForeground}
            style={[inputStyle, { flex: 1 }]}
          />
        </View>

        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Açıklama (opsiyonel)"
          placeholderTextColor={colors.mutedForeground}
          style={[inputStyle, { marginTop: 12, minHeight: 70 }]}
          multiline
        />

        <Text style={[styles.label, { color: colors.mutedForeground }]}>Tekrar</Text>
        <View style={[styles.pillRow, { flexWrap: 'wrap' }]}>
          {repeatOptions.map(([r, l]) => (
            <Pill key={r} label={l} active={repeat === r} onPress={() => setRepeat(r)} />
          ))}
        </View>

        <View style={[styles.notifyRow, { marginTop: 18 }]}>
          <Text style={{ color: colors.foreground, fontSize: 15 }}>Bildirim gönder</Text>
          <Switch
            value={notification}
            onValueChange={setNotification}
            trackColor={{ true: colors.primary, false: colors.border }}
          />
        </View>

        <Pressable
          onPress={save}
          style={[styles.save, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
        >
          <Text style={{ color: colors.primaryForeground, fontWeight: '800', fontSize: 16 }}>
            Ödemeyi kaydet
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
  pillRow: { flexDirection: 'row', marginBottom: 8 },
  input: { paddingHorizontal: 15, paddingVertical: 13, fontSize: 15 },
  row2: { flexDirection: 'row', marginTop: 12 },
  label: { fontSize: 13, fontWeight: '600', marginTop: 16, marginBottom: 10 },
  notifyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  save: { marginTop: 26, paddingVertical: 17, alignItems: 'center' },
});
