// S3 Trains — real search results for the journey in the draft.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Info } from 'lucide-react-native';
import { searchTrains, type Train } from '../src/api';
import { useAsync } from '../src/ui/useAsync';
import { Async, Card, Inset, Pill, Screen } from '../src/ui/kit';
import { useBooking } from '../src/booking';
import { niceDate, niceDuration, rupees, trainLabel } from '../src/format';
import { Colors, Typography, type ToneName } from '../src/theme/tokens';

/** Availability is the tool's words; we only choose the colour. */
export const toneFor = (a: string): ToneName =>
  a.includes('available') ? 'green' : a.includes('RAC') ? 'yellow' : 'red';
export const availText = (a: string) =>
  a === 'seats available'
    ? 'सीट उपलब्ध'
    : a === 'RAC'
      ? 'RAC'
      : a.startsWith('waiting list')
        ? `प्रतीक्षा सूची ${a.split(' ').pop()}`
        : a;

export default function ResultsScreen() {
  const router = useRouter();
  const { draft, set } = useBooking();
  const trains = useAsync(
    () => searchTrains(draft.fromCode, draft.toCode, draft.date),
    [draft.fromCode, draft.toCode, draft.date]
  );

  const pick = (t: Train) => {
    set({ train: t, travelClass: null });
    router.push('/class-detail');
  };

  return (
    <Screen
      title={`${draft.fromName || draft.fromCode} → ${draft.toName || draft.toCode}`}
      badge="S3"
    >
      <Text style={styles.sub}>{niceDate(draft.date)}</Text>
      <Async
        state={trains}
        retry={trains.retry}
        empty={
          <Card>
            <Text style={styles.emptyTitle}>इस रास्ते पर कोई ट्रेन नहीं मिली</Text>
            <Text style={styles.emptyBody}>
              दूसरी तारीख़ देखिए, या नीचे का गोला दबाकर पूछिए।
            </Text>
          </Card>
        }
      >
        {(list) =>
          list.map((t, i) => {
            const cheapest = [...t.classes].sort((a, b) => a.fare - b.fare)[0];
            return (
              <Card key={t.train_no} delay={i * 50} onPress={() => pick(t)}>
                <View style={styles.head}>
                  <Text style={styles.name} numberOfLines={1}>
                    {trainLabel(t)}
                  </Text>
                  <Text
                    style={styles.info}
                    onPress={() => router.push({ pathname: '/train/[no]', params: { no: t.train_no } })}
                  >
                    <Info size={18} color={Colors.blue} />
                  </Text>
                </View>
                <Inset>
                  <View style={styles.timeRow}>
                    <Text style={styles.time}>{t.dep}</Text>
                    <Text style={styles.dur}>{niceDuration(t.duration)}</Text>
                    <Text style={styles.time}>{t.arr}</Text>
                  </View>
                  <View style={styles.timeRow}>
                    <Text style={styles.code}>{t.from_code}</Text>
                    <View style={styles.line} />
                    <Text style={styles.code}>{t.to_code}</Text>
                  </View>
                </Inset>
                <View style={styles.foot}>
                  <Text style={styles.fare}>{rupees(cheapest.fare)} से</Text>
                  <Pill text={availText(cheapest.availability)} tone={toneFor(cheapest.availability)} />
                </View>
              </Card>
            );
          })
        }
      </Async>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sub: { fontFamily: Typography.regular, fontSize: 15, color: Colors.inkSecondary, paddingHorizontal: 4 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { flex: 1, fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink },
  info: { padding: 4 },
  timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  time: { fontFamily: Typography.bold, fontSize: 18, color: Colors.ink },
  dur: { fontFamily: Typography.regular, fontSize: 13, color: Colors.inkMuted },
  code: { fontFamily: Typography.regular, fontSize: 13, color: Colors.inkSecondary },
  line: { flex: 1, height: 1, backgroundColor: Colors.border },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  fare: { fontFamily: Typography.bold, fontSize: 18, color: Colors.ink },
  emptyTitle: { fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink },
  emptyBody: { fontFamily: Typography.regular, fontSize: 15, color: Colors.inkSecondary, lineHeight: 23 },
});
