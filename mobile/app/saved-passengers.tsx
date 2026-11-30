// यात्री — the people this user books for. Typed once, not every journey.
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Plus, Trash2, User } from 'lucide-react-native';
import { fetchPassengers, type Passenger } from '../src/api';
import { useAsync } from '../src/ui/useAsync';
import { Async, Button, Card, Inset, Screen } from '../src/ui/kit';
import { idType } from '../src/format';
import { usePrefs } from '../src/prefs';
import { t } from '../src/i18n';
import { Colors, Radii, Sizes, Typography } from '../src/theme/tokens';

const BASE = (process.env.EXPO_PUBLIC_GATEWAY_URL ?? 'ws://localhost:8000').replace(/^ws/, 'http');
const GENDERS = [
  { id: 'F', label: 'महिला' },
  { id: 'M', label: 'पुरुष' },
  { id: 'O', label: 'अन्य' },
];

export default function SavedPassengersScreen() {
  const { lang } = usePrefs();
  const c = t(lang);
  const list = useAsync(() => fetchPassengers(), []);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('F');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const years = Number(age);
    if (!name.trim() || !years || years < 1 || years > 120) {
      Alert.alert('नाम और सही उम्र भरिए');
      return;
    }
    setSaving(true);
    try {
      await fetch(`${BASE}/api/passengers/save`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), age: years, gender, local: name.trim() }),
      });
      setName('');
      setAge('');
      setAdding(false);
      list.retry();
    } catch {
      Alert.alert('सहेजा नहीं जा सका', 'फिर कोशिश कीजिए।');
    } finally {
      setSaving(false);
    }
  };

  const remove = (p: Passenger) =>
    Alert.alert(`${p.local || p.name} को हटाएँ?`, 'बुक किए टिकट पर कोई असर नहीं होगा।', [
      { text: 'रहने दीजिए', style: 'cancel' },
      {
        text: 'हटाइए',
        style: 'destructive',
        onPress: async () => {
          await fetch(`${BASE}/api/passengers/remove`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ passenger_id: p.id }),
          });
          list.retry();
        },
      },
    ]);

  return (
    <Screen title={c.passengers} hint="बोलकर कहें: “मेरी माँ को जोड़ो”">
      <Async state={list} retry={list.retry} empty={<Text style={styles.muted}>अभी कोई यात्री सहेजा नहीं है।</Text>}>
        {(people) =>
          people.map((p, i) => (
            <Card key={p.id} delay={i * 40}>
              <View style={styles.row}>
                <View style={styles.avatar}>
                  <User size={20} color={Colors.primary} />
                </View>
                <View style={styles.who}>
                  <Text style={styles.name}>{p.local || p.name}</Text>
                  <Text style={styles.detail}>
                    {p.age} वर्ष · {GENDERS.find((g) => g.id === p.gender)?.label ?? p.gender} · {idType(p.id_type)}
                  </Text>
                </View>
                <Pressable onPress={() => remove(p)} hitSlop={8} style={styles.del}>
                  <Trash2 size={18} color={Colors.redText} />
                </Pressable>
              </View>
            </Card>
          ))
        }
      </Async>

      {adding ? (
        <Card>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="पूरा नाम"
            placeholderTextColor={Colors.inkMuted}
            style={styles.input}
          />
          <TextInput
            value={age}
            onChangeText={(v) => setAge(v.replace(/\D/g, '').slice(0, 3))}
            keyboardType="number-pad"
            placeholder="उम्र"
            placeholderTextColor={Colors.inkMuted}
            style={styles.input}
          />
          <View style={styles.pills}>
            {GENDERS.map((g) => (
              <Pressable
                key={g.id}
                onPress={() => setGender(g.id)}
                style={[styles.pill, gender === g.id && styles.pillOn]}
              >
                <Text style={[styles.pillText, gender === g.id && styles.pillTextOn]}>{g.label}</Text>
              </Pressable>
            ))}
          </View>
          <Button label={saving ? 'सहेजा जा रहा है…' : 'सहेजिए'} onPress={save} />
          <Button label="रहने दीजिए" onPress={() => setAdding(false)} tone="quiet" />
        </Card>
      ) : (
        <Inset style={styles.addBox}>
          <Pressable onPress={() => setAdding(true)} style={styles.add}>
            <Plus size={20} color={Colors.primary} />
            <Text style={styles.addText}>नया यात्री जोड़िए</Text>
          </Pressable>
        </Inset>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 42, height: 42, borderRadius: 999, backgroundColor: Colors.primaryTint,
    alignItems: 'center', justifyContent: 'center',
  },
  who: { flex: 1, gap: 2 },
  name: { fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink },
  detail: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkSecondary },
  del: { padding: 8 },
  input: {
    height: Sizes.input, borderRadius: Radii.inset, backgroundColor: Colors.inset,
    paddingHorizontal: 14, fontFamily: Typography.regular, fontSize: 16, color: Colors.ink,
  },
  pills: { flexDirection: 'row', gap: 8 },
  pill: {
    paddingHorizontal: 16, height: 44, justifyContent: 'center', borderRadius: Radii.pill,
    backgroundColor: Colors.inset, borderWidth: 1, borderColor: Colors.border,
  },
  pillOn: { backgroundColor: Colors.primaryTint, borderColor: Colors.primary },
  pillText: { fontFamily: Typography.medium, fontSize: 15, color: Colors.inkSecondary },
  pillTextOn: { fontFamily: Typography.semiBold, color: Colors.primary },
  addBox: { marginTop: 4 },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 8 },
  addText: { fontFamily: Typography.semiBold, fontSize: 16, color: Colors.primary },
  muted: { fontFamily: Typography.regular, fontSize: 15, color: Colors.inkMuted, padding: 16 },
});
