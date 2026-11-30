// ट्रेन की जानकारी — the train itself, not a ticket on it: which days it
// runs, how far it goes, where it stops, what a seat costs.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Radio } from 'lucide-react-native';
import { fetchTrainInfo } from '../../src/api';
import { useAsync } from '../../src/ui/useAsync';
import { Async, Card, Inset, Pill, Row, Screen, SectionTitle } from '../../src/ui/kit';
import { niceDuration, trainLabel } from '../../src/format';
import { usePrefs } from '../../src/prefs';
import { t } from '../../src/i18n';
import { Colors, Radii, Typography, type ToneName } from '../../src/theme/tokens';

/** Availability is words from the tool — never a number we made up. */
const toneFor = (availability: string): ToneName =>
  availability.includes('available') ? 'green' : availability.includes('RAC') ? 'yellow' : 'red';

const AVAIL_HI: Record<string, string> = {
  'seats available': 'सीट उपलब्ध',
  RAC: 'RAC',
};
const availText = (a: string) =>
  AVAIL_HI[a] ?? (a.startsWith('waiting list') ? `प्रतीक्षा सूची ${a.split(' ').pop()}` : a);

export default function TrainInfoScreen() {
  const { no } = useLocalSearchParams<{ no: string }>();
  const router = useRouter();
  const { lang } = usePrefs();
  const c = t(lang);
  const info = useAsync(() => fetchTrainInfo(String(no)), [no]);

  return (
    <Screen title={c.trainInfo} badge="T4">
      <Async state={info} retry={info.retry}>
        {(d) => (
          <>
            <Card>
              <Text style={styles.name}>
                {trainLabel(d)}
              </Text>
              <Text style={styles.route}>
                {d.route[0]?.local ?? d.from_code} → {d.route[d.route.length - 1]?.local ?? d.to_code}
              </Text>
              <Inset>
                <Row label={c.duration} value={niceDuration(d.duration)} />
                <Row label={c.distance} value={`${d.distance_km.toLocaleString('en-IN')} किमी`} />
                <Row label={c.halts} value={String(d.halts)} />
              </Inset>
              <Pressable
                style={styles.liveBtn}
                onPress={() => router.push({ pathname: '/live', params: { train: d.train_no } })}
              >
                <Radio size={18} color={Colors.primary} />
                <Text style={styles.liveText}>अभी कहाँ है, देखिए</Text>
              </Pressable>
            </Card>

            <SectionTitle>{c.runsOn}</SectionTitle>
            <Card>
              <View style={styles.days}>
                {c.days.map((day, i) => (
                  <View key={day} style={[styles.day, d.runs_on[i] && styles.dayOn]}>
                    <Text style={[styles.dayText, d.runs_on[i] && styles.dayTextOn]}>{day}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.note}>
                {d.runs_on.every(Boolean) ? 'यह ट्रेन रोज़ चलती है।' : 'नीले दिनों में चलती है।'}
              </Text>
            </Card>

            <SectionTitle>{c.fares}</SectionTitle>
            <Card>
              {d.classes.map((cl) => (
                <Inset key={cl.code} style={styles.fareRow}>
                  <View style={styles.fareLeft}>
                    <Text style={styles.className}>{cl.local || cl.label}</Text>
                    <Text style={styles.classCode}>{cl.code}</Text>
                  </View>
                  <View style={styles.fareRight}>
                    <Text style={styles.fare}>₹{cl.fare.toLocaleString('en-IN')}</Text>
                    <Pill text={availText(cl.availability)} tone={toneFor(cl.availability)} />
                  </View>
                </Inset>
              ))}
            </Card>

            <SectionTitle>{c.route}</SectionTitle>
            <Card>
              {d.route.map((st, i) => (
                <View key={st.code} style={styles.stop}>
                  <View style={styles.rail}>
                    <View style={styles.dot} />
                    {i < d.route.length - 1 && <View style={styles.line} />}
                  </View>
                  <View style={styles.stopBody}>
                    <Text style={styles.stopName}>
                      {st.local ?? st.name} <Text style={styles.code}>({st.code})</Text>
                    </Text>
                    <Text style={styles.time}>{st.time}</Text>
                  </View>
                </View>
              ))}
            </Card>
          </>
        )}
      </Async>
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontFamily: Typography.semiBold, fontSize: 19, color: Colors.ink },
  route: { fontFamily: Typography.regular, fontSize: 15, color: Colors.inkSecondary },
  liveBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 2 },
  liveText: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.primary },
  days: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  day: {
    minWidth: 46, height: 40, paddingHorizontal: 6, borderRadius: Radii.inset,
    backgroundColor: Colors.inset, alignItems: 'center', justifyContent: 'center',
  },
  dayOn: { backgroundColor: Colors.primaryTint },
  dayText: { fontFamily: Typography.medium, fontSize: 13, color: Colors.inkMuted },
  dayTextOn: { fontFamily: Typography.semiBold, color: Colors.primary },
  note: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkSecondary },
  fareRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  fareLeft: { gap: 2 },
  fareRight: { alignItems: 'flex-end', gap: 6 },
  className: { fontFamily: Typography.semiBold, fontSize: 16, color: Colors.ink },
  classCode: { fontFamily: Typography.regular, fontSize: 13, color: Colors.inkMuted },
  fare: { fontFamily: Typography.bold, fontSize: 18, color: Colors.ink },
  stop: { flexDirection: 'row', gap: 12 },
  rail: { alignItems: 'center', width: 16 },
  dot: { width: 10, height: 10, borderRadius: 999, backgroundColor: Colors.primary, marginTop: 5 },
  line: { flex: 1, width: 2, backgroundColor: Colors.border, marginVertical: 2 },
  stopBody: { flex: 1, paddingBottom: 12 },
  stopName: { fontFamily: Typography.semiBold, fontSize: 16, color: Colors.ink },
  code: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkMuted },
  time: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkSecondary },
});
