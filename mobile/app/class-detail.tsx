// S4 Class and fare — the real classes on the train the user picked, with
// the words the tool used for availability, never a number we invented.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, Inset, Pill, Screen } from '../src/ui/kit';
import { useBooking } from '../src/booking';
import { availText, toneFor } from './results';
import { niceDate, rupees, trainLabel } from '../src/format';
import { SamjhaoSheet, type SamjhaoTopic } from '../src/components/SamjhaoSheet';
import { Colors, Radii, Typography } from '../src/theme/tokens';

/** The word on the chip is the thing people get stuck on, so it explains itself. */
const topicFor = (a: string): SamjhaoTopic =>
  a.includes('RAC') ? 'RAC' : a.startsWith('waiting list') ? 'WL' : 'CLASS';

export default function ClassDetailScreen() {
  const router = useRouter();
  const { draft, set } = useBooking();
  const [topic, setTopic] = React.useState<SamjhaoTopic | null>(null);
  const train = draft.train;

  if (!train) {
    return (
      <Screen title="क्लास व किराया" badge="S4">
        <Card>
          <Text style={styles.empty}>पहले ट्रेन चुनिए।</Text>
          <Button label="ट्रेनें देखिए" onPress={() => router.replace('/results')} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen
      title="क्लास व किराया"
      badge="S4"
      action={
        draft.travelClass
          ? {
              label: 'आगे बढ़िए →',
              note: `${draft.travelClass.code} · ${rupees(draft.travelClass.fare)}`,
              onPress: () => router.push('/passengers'),
            }
          : undefined
      }
    >
      <Card>
        <Text style={styles.name}>{trainLabel(train)}</Text>
        <Text style={styles.sub}>
          {train.from_code} {train.dep} → {train.to_code} {train.arr} · {niceDate(draft.date, false)}
        </Text>
      </Card>

      {train.classes.map((cl, i) => {
        const chosen = draft.travelClass?.code === cl.code;
        return (
          <Card key={cl.code} delay={i * 50} onPress={() => set({ travelClass: cl })}>
            <View style={[styles.row, chosen && styles.chosen]}>
              <View style={styles.left}>
                <Text style={styles.cls}>{cl.local || cl.label}</Text>
                <Text style={styles.code}>{cl.code}</Text>
              </View>
              <View style={styles.right}>
                <Text style={styles.fare}>{rupees(cl.fare)}</Text>
                <Pill text={availText(cl.availability)} tone={toneFor(cl.availability)} />
              </View>
            </View>
            <Inset>
              <Text style={styles.explain} onPress={() => setTopic(topicFor(cl.availability))}>
                इसका मतलब क्या है? समझाइए
              </Text>
            </Inset>
          </Card>
        );
      })}

      <SamjhaoSheet
        visible={topic !== null}
        initialTopic={topic ?? 'CLASS'}
        onClose={() => setTopic(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontFamily: Typography.semiBold, fontSize: 18, color: Colors.ink },
  sub: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkSecondary },
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderRadius: Radii.inset, padding: 4,
  },
  chosen: { backgroundColor: Colors.blueTint },
  left: { gap: 2 },
  right: { alignItems: 'flex-end', gap: 6 },
  cls: { fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink },
  code: { fontFamily: Typography.regular, fontSize: 13, color: Colors.inkMuted },
  fare: { fontFamily: Typography.bold, fontSize: 19, color: Colors.ink },
  explain: { fontFamily: Typography.semiBold, fontSize: 14, color: Colors.blue },
  empty: { fontFamily: Typography.regular, fontSize: 16, color: Colors.inkSecondary },
});
