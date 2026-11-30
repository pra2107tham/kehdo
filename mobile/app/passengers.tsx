// S5 Who is travelling — the saved list, tapped rather than typed.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Plus, ShieldCheck, User } from 'lucide-react-native';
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
      {/* Privacy Notice */}
      <View style={styles.safeRow}>
        <ShieldCheck size={18} color={Colors.primary} />
        <Text style={styles.safeText}>
          आपके यात्रियों का ब्योरा सुरक्षित रहता है।
        </Text>
      </View>

      <Async state={saved} retry={saved.retry}>
        {(people) =>
          people.map((p, i) => {
            const on = draft.passengers.some((x) => x.id === p.id);
            return (
              <Card
                key={p.id}
                delay={i * 40}
                selected={on}
                onPress={() => toggle(p)}
                style={on ? styles.cardOn : undefined}
              >
                <View style={styles.row}>
                  <View style={[styles.avatar, on && styles.avatarOn]}>
                    {on ? (
                      <Check size={20} color="#FFFFFF" />
                    ) : (
                      <User size={20} color={Colors.primary} />
                    )}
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
        <Plus size={20} color={Colors.primary} />
        <Text style={styles.addText}>नया यात्री जोड़िए</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primaryTint,
    borderRadius: Radii.inset,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 4,
  },
  safeText: {
    flex: 1,
    fontFamily: Typography.medium,
    fontSize: 13,
    color: Colors.primary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardOn: {
    borderColor: Colors.primary,
    backgroundColor: Colors.inset,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOn: {
    backgroundColor: Colors.primary,
  },
  who: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: Typography.semiBold,
    fontSize: 17,
    color: Colors.ink,
  },
  detail: {
    fontFamily: Typography.regular,
    fontSize: 14,
    color: Colors.inkSecondary,
  },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radii.card,
    backgroundColor: Colors.inset,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 4,
  },
  addText: {
    fontFamily: Typography.semiBold,
    fontSize: 16,
    color: Colors.primary,
  },
});
