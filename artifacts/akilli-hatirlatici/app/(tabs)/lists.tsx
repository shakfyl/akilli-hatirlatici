import React, { useState } from 'react';
import {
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
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/contexts/AppContext';
import { useColors } from '@/hooks/useColors';
import { Card, EmptyState, PageHeader, Pill, SectionTitle } from '@/components/ui';
import { generateId } from '@/utils/id';

export default function ListsScreen() {
  const { data, setShoppingLists, addShoppingList, deleteShoppingList, addRoutine, deleteRoutine, completeRoutine } =
    useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'lists' | 'routines'>('lists');
  const [open, setOpen] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');
  const [newListName, setNewListName] = useState('');
  const [newRoutineName, setNewRoutineName] = useState('');
  const [newRoutineDays, setNewRoutineDays] = useState('7');

  const addItem = (id: string) => {
    if (!itemName.trim()) return;
    setShoppingLists(
      data.shoppingLists.map((l) =>
        l.id === id
          ? { ...l, items: [...l.items, { id: generateId(), name: itemName.trim(), quantity: '1', completed: false }] }
          : l,
      ),
    );
    setItemName('');
  };

  const toggleItem = (lid: string, iid: string) =>
    setShoppingLists(
      data.shoppingLists.map((l) =>
        l.id === lid ? { ...l, items: l.items.map((i) => (i.id === iid ? { ...i, completed: !i.completed } : i)) } : l,
      ),
    );

  const removeList = (id: string, name: string) =>
    Alert.alert('Liste silinsin mi?', `"${name}" listesi kalıcı olarak silinecek.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => deleteShoppingList(id) },
    ]);

  const createList = () => {
    if (!newListName.trim()) return;
    addShoppingList(newListName.trim());
    setNewListName('');
  };

  const createRoutine = () => {
    if (!newRoutineName.trim()) return;
    const days = Math.max(1, Number(newRoutineDays) || 7);
    addRoutine(newRoutineName.trim(), days, data.categories[0]?.id || 'diger');
    setNewRoutineName('');
    setNewRoutineDays('7');
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: colors.muted, color: colors.foreground, borderRadius: colors.radius },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 190 : 150, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader title="Listeler" subtitle="Alışveriş ve düzenli bakım" />
        <View style={styles.tabs}>
          <Pill label="Alışveriş" active={mode === 'lists'} onPress={() => setMode('lists')} />
          <Pill label="Bakım takibi" active={mode === 'routines'} onPress={() => setMode('routines')} />
        </View>

        {mode === 'lists' ? (
          <>
            {data.shoppingLists.length === 0 && (
              <EmptyState icon="basket-outline" title="Henüz liste yok" text="Aşağıdan yeni bir liste oluştur." />
            )}
            {data.shoppingLists.map((l) => (
              <Card key={l.id} style={styles.card}>
                <Pressable onPress={() => setOpen(open === l.id ? null : l.id)}>
                  <View style={styles.head}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.name, { color: colors.foreground }]}>{l.name}</Text>
                      <Text style={{ color: colors.mutedForeground, marginTop: 2 }}>
                        {l.items.filter((i) => !i.completed).length} ürün kaldı
                      </Text>
                    </View>
                    <Pressable onPress={() => removeList(l.id, l.name)} hitSlop={10}>
                      <Ionicons name="trash-outline" size={18} color={colors.mutedForeground} />
                    </Pressable>
                  </View>
                </Pressable>
                {open === l.id && (
                  <View>
                    {l.items.map((i) => (
                      <Pressable
                        key={i.id}
                        onPress={() => toggleItem(l.id, i.id)}
                        style={[styles.item, { borderBottomColor: colors.border }]}
                      >
                        <View
                          style={[
                            styles.itemCheck,
                            { borderColor: colors.border, backgroundColor: i.completed ? colors.primary : 'transparent' },
                          ]}
                        />
                        <Text
                          style={[
                            { flex: 1, color: colors.foreground },
                            i.completed && { textDecorationLine: 'line-through', opacity: 0.45 },
                          ]}
                        >
                          {i.name}
                        </Text>
                        <Text style={{ color: colors.mutedForeground }}>{i.quantity}</Text>
                      </Pressable>
                    ))}
                    <View style={[styles.add, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
                      <TextInput
                        value={itemName}
                        onChangeText={setItemName}
                        placeholder="Ürün ekle"
                        placeholderTextColor={colors.mutedForeground}
                        style={{ flex: 1, color: colors.foreground }}
                        onSubmitEditing={() => addItem(l.id)}
                      />
                      <Pressable onPress={() => addItem(l.id)} hitSlop={10}>
                        <Ionicons name="add-circle" size={26} color={colors.primary} />
                      </Pressable>
                    </View>
                    <Pressable
                      onPress={() => setShoppingLists(data.shoppingLists.map((x) => (x.id === l.id ? { ...x, items: x.items.filter((i) => !i.completed) } : x)))}
                    >
                      <Text style={{ color: colors.mutedForeground, textAlign: 'right', marginTop: 12, fontSize: 13 }}>
                        Tamamlananları temizle
                      </Text>
                    </Pressable>
                  </View>
                )}
              </Card>
            ))}
            <Card style={styles.card}>
              <Text style={[styles.name, { color: colors.foreground, marginBottom: 10 }]}>Yeni liste</Text>
              <View style={[styles.add, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
                <TextInput
                  value={newListName}
                  onChangeText={setNewListName}
                  placeholder="Liste adı"
                  placeholderTextColor={colors.mutedForeground}
                  style={{ flex: 1, color: colors.foreground }}
                  onSubmitEditing={createList}
                />
                <Pressable onPress={createList} hitSlop={10}>
                  <Ionicons name="add-circle" size={26} color={colors.primary} />
                </Pressable>
              </View>
            </Card>
          </>
        ) : (
          <>
            {data.routines.length === 0 && (
              <EmptyState icon="repeat-outline" title="Henüz rutin yok" text="Aşağıdan yeni bir bakım rutini ekle." />
            )}
            {data.routines.map((r) => (
              <Card key={r.id} style={styles.card}>
                <View style={styles.head}>
                  <Text style={[styles.name, { color: colors.foreground }]}>{r.title}</Text>
                  <Pressable onPress={() => deleteRoutine(r.id)} hitSlop={10}>
                    <Ionicons name="trash-outline" size={18} color={colors.mutedForeground} />
                  </Pressable>
                </View>
                <Text style={{ color: colors.mutedForeground, marginTop: 6 }}>
                  Son: {r.lastDate || 'Henüz yapılmadı'} • Sonraki: {r.nextDate}
                </Text>
                <Text style={{ color: colors.mutedForeground, marginTop: 4 }}>
                  Her {r.intervalDays} günde bir • {r.history.length} kayıt
                </Text>
                <Pressable
                  style={[styles.doneBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
                  onPress={() => completeRoutine(r.id)}
                >
                  <Text style={{ color: colors.primaryForeground, fontWeight: '800' }}>Şimdi yaptım</Text>
                </Pressable>
              </Card>
            ))}
            <Card style={styles.card}>
              <Text style={[styles.name, { color: colors.foreground, marginBottom: 10 }]}>Yeni rutin</Text>
              <TextInput
                value={newRoutineName}
                onChangeText={setNewRoutineName}
                placeholder="Rutin adı"
                placeholderTextColor={colors.mutedForeground}
                style={inputStyle}
              />
              <Text style={{ color: colors.mutedForeground, marginTop: 12, marginBottom: 8, fontSize: 13 }}>
                Kaç günde bir?
              </Text>
              <View style={{ flexDirection: 'row' }}>
                {[1, 2, 3, 7, 14, 30].map((n) => (
                  <Pill
                    key={n}
                    label={`${n} gün`}
                    active={newRoutineDays === String(n)}
                    onPress={() => setNewRoutineDays(String(n))}
                  />
                ))}
              </View>
              <Pressable
                style={[styles.doneBtn, { backgroundColor: colors.primary, borderRadius: colors.radius, marginTop: 14 }]}
                onPress={createRoutine}
              >
                <Text style={{ color: colors.primaryForeground, fontWeight: '800' }}>Rutin ekle</Text>
              </Pressable>
            </Card>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', paddingHorizontal: 20, paddingBottom: 16 },
  card: { marginHorizontal: 20, marginBottom: 12 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 17, fontWeight: '800' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth },
  itemCheck: { width: 20, height: 20, borderRadius: 7, borderWidth: 1 },
  add: { flexDirection: 'row', alignItems: 'center', marginTop: 10, padding: 12, gap: 8 },
  doneBtn: { alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 10, marginTop: 12 },
  input: { paddingHorizontal: 15, paddingVertical: 13, fontSize: 15 },
});
