import React, { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '@/contexts/AppContext';
import { useColors } from '@/hooks/useColors';
import { Card, EmptyState, PageHeader } from '@/components/ui';
import {
  PAYMENT_CATEGORY_ICONS,
  PAYMENT_CATEGORY_LABELS,
  Payment,
} from '@/types/app';
import { today } from '@/utils/date';

const money = (v: number) =>
  new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(v);

function PaymentCard({ payment }: { payment: Payment }) {
  const colors = useColors();
  const { togglePayment, deletePayment } = useApp();
  const overdue = !payment.paid && payment.dueDate < today();

  const handleLongPress = () => {
    Alert.alert(payment.title, 'Ne yapmak istersin?', [
      { text: 'İptal', style: 'cancel' },
      {
        text: payment.paid ? 'Ödenmedi olarak işaretle' : 'Ödendi olarak işaretle',
        onPress: () => togglePayment(payment.id),
      },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Ödemeyi sil', 'Bu ödeme kalıcı olarak silinecek.', [
            { text: 'İptal', style: 'cancel' },
            { text: 'Sil', style: 'destructive', onPress: () => deletePayment(payment.id) },
          ]),
      },
    ]);
  };

  return (
    <Pressable onPress={() => togglePayment(payment.id)} onLongPress={handleLongPress}>
      <Card style={[styles.payCard, payment.paid && { opacity: 0.55 }]}>
        <View style={styles.payRow}>
          {/* Category icon */}
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: payment.paid
                  ? colors.secondary
                  : overdue
                  ? '#FEF2F2'
                  : colors.secondary,
              },
            ]}
          >
            <Ionicons
              name={(PAYMENT_CATEGORY_ICONS[payment.category] as any) || 'card'}
              size={20}
              color={
                payment.paid
                  ? colors.mutedForeground
                  : overdue
                  ? '#EF4444'
                  : colors.primary
              }
            />
          </View>

          {/* Title + meta */}
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.payTitle,
                { color: colors.foreground },
                payment.paid && { textDecorationLine: 'line-through' },
              ]}
              numberOfLines={1}
            >
              {payment.title}
            </Text>
            <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 2 }}>
              {PAYMENT_CATEGORY_LABELS[payment.category]} •{' '}
              {overdue ? (
                <Text style={{ color: '#EF4444' }}>Gecikmiş</Text>
              ) : payment.paid ? (
                'Ödendi'
              ) : (
                payment.dueDate
              )}
            </Text>
          </View>

          {/* Amount */}
          <Text
            style={[
              styles.payAmount,
              {
                color: payment.paid
                  ? colors.mutedForeground
                  : overdue
                  ? '#EF4444'
                  : colors.foreground,
              },
            ]}
          >
            {money(payment.amount)}
          </Text>

          {/* Check */}
          <Ionicons
            name={payment.paid ? 'checkmark-circle' : 'ellipse-outline'}
            size={22}
            color={payment.paid ? '#22C55E' : colors.border}
            style={{ marginLeft: 10 }}
          />
        </View>
      </Card>
    </Pressable>
  );
}

export default function PaymentsScreen() {
  const { data } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [showPaid, setShowPaid] = useState(false);

  const now0 = today();
  const now = new Date();

  const { overdue, upcoming, paid, summary } = useMemo(() => {
    const paidOnes = data.payments.filter((p) => p.paid && p.paidAt);

    const sumPaid = (scope: 'today' | 'month' | 'year' | 'all') =>
      Math.round(
        paidOnes
          .filter((p) => {
            const d = new Date(p.paidAt as string);
            if (scope === 'today') return p.paidAt?.slice(0, 10) === now0;
            if (scope === 'month')
              return (
                d.getFullYear() === now.getFullYear() &&
                d.getMonth() === now.getMonth()
              );
            if (scope === 'year') return d.getFullYear() === now.getFullYear();
            return true;
          })
          .reduce((s, p) => s + p.amount, 0) * 100,
      ) / 100;

    return {
      overdue: data.payments
        .filter((p) => !p.paid && p.dueDate < now0)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      upcoming: data.payments
        .filter((p) => !p.paid && p.dueDate >= now0)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      paid: paidOnes.sort((a, b) => (b.paidAt ?? '').localeCompare(a.paidAt ?? '')),
      summary: {
        today: sumPaid('today'),
        month: sumPaid('month'),
        year: sumPaid('year'),
        all: sumPaid('all'),
      },
    };
  }, [data.payments, now0]);

  const SectionHeader = ({ label, count }: { label: string; count: number }) => (
    <Text style={[styles.section, { color: colors.foreground }]}>
      {label}
      {count > 0 && (
        <Text style={{ color: colors.mutedForeground, fontSize: 14 }}> ({count})</Text>
      )}
    </Text>
  );

  return (
    <View
      style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 12 }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingBottom: Platform.OS === 'web' ? 190 : 150,
          paddingTop: 8,
        }}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader
          title="Ödemeler"
          subtitle="Ödeme takibi ve harcamaların"
          right={
            <Pressable
              onPress={() => router.push('/new-payment')}
              hitSlop={10}
              style={[styles.addBtn, { backgroundColor: colors.primary }]}
            >
              <Ionicons name="add" size={22} color={colors.primaryForeground} />
            </Pressable>
          }
        />

        {/* Summary stats */}
        <View style={styles.grid}>
          {(
            [
              ['Bugün', money(summary.today)],
              ['Bu ay', money(summary.month)],
              ['Bu yıl', money(summary.year)],
              ['Toplam', money(summary.all)],
            ] as const
          ).map(([l, v]) => (
            <Card key={l} style={styles.stat}>
              <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>{l}</Text>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: '800',
                  color: colors.foreground,
                  marginTop: 6,
                }}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {v}
              </Text>
            </Card>
          ))}
        </View>

        {/* Overdue */}
        {overdue.length > 0 && (
          <>
            <SectionHeader label="⚠️ Gecikmiş" count={overdue.length} />
            {overdue.map((p) => (
              <PaymentCard key={p.id} payment={p} />
            ))}
          </>
        )}

        {/* Upcoming */}
        <SectionHeader label="Yaklaşan" count={upcoming.length} />
        {upcoming.length === 0 ? (
          <EmptyState
            icon="checkmark-circle-outline"
            title="Yaklaşan ödeme yok"
            text="Yeni bir ödeme eklemek için sağ üstteki + butonunu kullan."
          />
        ) : (
          upcoming.map((p) => <PaymentCard key={p.id} payment={p} />)
        )}

        {/* Paid — collapsible */}
        {paid.length > 0 && (
          <>
            <Pressable
              onPress={() => setShowPaid((v) => !v)}
              style={styles.toggleRow}
            >
              <Text style={[styles.section, { color: colors.foreground, marginTop: 0 }]}>
                Ödenenler ({paid.length})
              </Text>
              <Ionicons
                name={showPaid ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.mutedForeground}
              />
            </Pressable>
            {showPaid && paid.map((p) => <PaymentCard key={p.id} payment={p} />)}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    fontSize: 17,
    fontWeight: '800',
    marginHorizontal: 20,
    marginTop: 18,
    marginBottom: 6,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14, marginBottom: 4 },
  stat: { width: '46%', margin: '2%' },
  payCard: { marginHorizontal: 14, marginBottom: 8 },
  payRow: { flexDirection: 'row', alignItems: 'center' },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  payTitle: { fontSize: 15, fontWeight: '600' },
  payAmount: { fontSize: 16, fontWeight: '800', marginLeft: 8 },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginTop: 18,
    marginBottom: 6,
  },
});
