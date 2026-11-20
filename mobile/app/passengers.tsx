import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Check, Plus, ShieldCheck, User } from 'lucide-react-native';
import { Colors, Radii, Sizes, Typography } from '../src/theme/tokens';
import { VoiceOrb } from '../src/components/VoiceOrb';

interface Passenger {
  id: string;
  name: string;
  age: string;
  gender: 'महिला' | 'पुरुष';
  berth: string;
  selected: boolean;
}

export default function PassengersScreen() {
  const router = useRouter();
  const [passengers, setPassengers] = useState<Passenger[]>([
    { id: '1', name: 'सुनीता शर्मा', age: '55', gender: 'महिला', berth: 'नीचे की बर्थ (Lower)', selected: true },
    { id: '2', name: 'राजेश शर्मा', age: '59', gender: 'पुरुष', berth: 'साइड लोअर', selected: false },
  ]);
  const [phone, setPhone] = useState('9820123456');
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState('');

  const toggleSelect = (id: string) => {
    setPassengers((prev) =>
      prev.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p))
    );
  };

  const addPassenger = () => {
    if (!newName.trim() || !newAge.trim()) return;
    setPassengers((prev) => [
      ...prev,
      { id: Date.now().toString(), name: newName.trim(), age: newAge.trim(), gender: 'महिला', berth: 'कोई भी', selected: true },
    ]);
    setNewName('');
    setNewAge('');
    setAdding(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.headline}>यात्री चुनिए</Text>
        <Text style={styles.subline}>टैप करें या बोलें: “नाम सुनीता, उम्र पचपन, महिला”</Text>

        {passengers.map((p) => (
          <Pressable
            key={p.id}
            onPress={() => toggleSelect(p.id)}
            style={[styles.card, p.selected && styles.cardSelected]}
          >
            <View style={styles.avatar}>
              <User size={22} color={p.selected ? Colors.blue : Colors.inkSecondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{p.name}</Text>
              <Text style={styles.meta}>
                {p.age} वर्ष · {p.gender} · {p.berth}
              </Text>
            </View>
            <View style={[styles.checkCircle, p.selected && styles.checkCircleActive]}>
              {p.selected && <Check size={16} color="#FFFFFF" strokeWidth={3} />}
            </View>
          </Pressable>
        ))}

        {adding ? (
          <View style={styles.formCard}>
            <TextInput
              placeholder="पूरा नाम"
              value={newName}
              onChangeText={setNewName}
              style={styles.input}
            />
            <TextInput
              placeholder="उम्र"
              keyboardType="number-pad"
              value={newAge}
              onChangeText={setNewAge}
              style={styles.input}
            />
            <Pressable onPress={addPassenger} style={styles.smallBtn}>
              <Text style={styles.smallBtnText}>जोड़िए</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={() => setAdding(true)} style={styles.addBtn}>
            <Plus size={20} color={Colors.blue} />
            <Text style={styles.addBtnText}>नया यात्री जोड़िए</Text>
          </Pressable>
        )}

        <View style={styles.phoneCard}>
          <Text style={styles.label}>टिकट अपडेट के लिए मोबाइल नंबर</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            maxLength={10}
            style={styles.input}
          />
        </View>

        <View style={styles.privacyRow}>
          <ShieldCheck size={16} color={Colors.greenText} />
          <Text style={styles.privacyText}>सहेजी गई जानकारी सिर्फ़ आपके फ़ोन में रहती है।</Text>
        </View>
      </ScrollView>

      <View style={styles.dock}>
        <VoiceOrb state="idle" size={64} onPress={() => {}} />
        <Pressable onPress={() => router.push('/review')} style={styles.cta}>
          <Text style={styles.ctaText}>आगे बढ़िए →</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: 20, paddingBottom: 100 },
  headline: { fontFamily: Typography.bold, fontSize: 26, color: Colors.ink },
  subline: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkSecondary, marginTop: 4, marginBottom: 20 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    marginBottom: Sizes.cardGap,
    gap: 14,
  },
  cardSelected: { backgroundColor: Colors.blueTint },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontFamily: Typography.bold, fontSize: 16, color: Colors.ink },
  meta: { fontFamily: Typography.regular, fontSize: 13, color: Colors.inkSecondary, marginTop: 2 },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleActive: { backgroundColor: Colors.blue },
  addBtn: {
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 8,
  },
  addBtnText: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.blue },
  formCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    gap: 10,
    marginVertical: 8,
  },
  phoneCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    marginTop: Sizes.cardGap,
  },
  label: { fontFamily: Typography.semiBold, fontSize: 14, color: Colors.inkSecondary, marginBottom: 8 },
  input: {
    height: Sizes.input,
    borderRadius: Radii.tile,
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 16,
    fontFamily: Typography.medium,
    fontSize: 16,
    color: Colors.ink,
  },
  smallBtn: {
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallBtnText: { fontFamily: Typography.semiBold, color: '#FFFFFF', fontSize: 15 },
  privacyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, paddingHorizontal: 4 },
  privacyText: { fontFamily: Typography.regular, fontSize: 13, color: Colors.greenText },
  dock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: Colors.bg,
  },
  cta: {
    flex: 1,
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: { fontFamily: Typography.bold, fontSize: 17, color: '#FFFFFF' },
});
