// S5 Who is travelling — the saved list, tapped rather than typed.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Plus, User } from 'lucide-react-native';
import { fetchPassengers, type Passenger } from '../src/api';
import { useAsync } from '../src/ui/useAsync';
import { Async, Card, Screen } from '../src/ui/kit';
import { useBooking, total } from '../src/booking';
import { idType, rupees } from '../src/format';
import { Colors, Radii, Typography } from '../src/theme/tokens';

const GENDER: Record<string, string> = { F: 'महिला', M: 'पुरुष', O: 'अन्य' };

export default function PassengersScreen() {
  const router = useRouter();
  const { draft, set } = useBooking();
  const saved = useAsync(() => fetchPassengers(), []);

  const toggle = (p: Passenger) =>
    set({
      passengers: draft.passengers.some((x) => x.id === p.id)
        ? draft.passengers.filter((x) => x.id !== p.id)
        : [...draft.passengers, p],
    });

  return (
    <Screen
      title="यात्री चुनिए"
      badge="S5"
      action={
        draft.passengers.length && draft.travelClass
          ? {
              label: `आगे बढ़िए → (${draft.passengers.length})`,
              note: rupees(total(draft)),
              onPress: () => router.push('/review'),
            }
          : undefined
      }
    >
      <Async state={saved} retry={saved.retry}>
        {(people) =>
          people.map((p, i) => {
            const on = draft.passengers.some((x) => x.id === p.id);
            return (
              <Card key={p.id} delay={i * 40} onPress={() => toggle(p)}>
                <View style={styles.row}>
                  <View style={[styles.avatar, on && styles.avatarOn]}>
                    {on ? <Check size={20} color="#FFFFFF" /> : <User size={20} color={Colors.blue} />}
                  </View>
                  <View style={styles.who}>
                    <Text style={styles.name}>{p.local || p.name}</Text>
                    <Text style={styles.detail}>
                      {p.age} वर्ष · {GENDER[p.gender] ?? p.gender} · {idType(p.id_type)}
                    </Text>
                  </View>
                </View>
              </Card>
            );
          })
        }
      </Async>

      <Pressable onPress={() => router.push('/saved-passengers')} style={styles.add}>
        <Plus size={20} color={Colors.blue} />
        <Text style={styles.addText}>नया यात्री जोड़िए</Text>
      </Pressable>

    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 44, height: 44, borderRadius: 999, backgroundColor: Colors.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarOn: { backgroundColor: Colors.blue },
  who: { flex: 1, gap: 2 },
  name: { fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink },
  detail: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkSecondary },
  add: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: Radii.card, backgroundColor: Colors.inset,
    borderWidth: 1, borderColor: Colors.border,
  },
  addText: { fontFamily: Typography.semiBold, fontSize: 16, color: Colors.blue },
});
