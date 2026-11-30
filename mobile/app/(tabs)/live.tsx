// ट्रेन कहाँ है? — a running train as a timeline, because "where is it" is a
// question about a place on a line, not a number on a dial.
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { RefreshCw } from 'lucide-react-native';
import { fetchLiveStatus } from '../../src/api';
import { useAsync } from '../../src/ui/useAsync';
import { Async, Card, Inset, Pill, Screen } from '../../src/ui/kit';
import { trainLabel } from '../../src/format';
import { Colors, Radii, Sizes, Typography } from '../../src/theme/tokens';

export default function LiveScreen() {
  // Arriving from a train screen, show that train rather than the last one.
  const { train } = useLocalSearchParams<{ train?: string }>();
  const [input, setInput] = useState(train ?? '11021');
  const [trainNo, setTrainNo] = useState(train ?? '11021');

  useEffect(() => {
    if (train) {
      setInput(train);
      setTrainNo(train);
    }
  }, [train]);
  const live = useAsync(() => fetchLiveStatus(trainNo), [trainNo]);

  // Minutes, in words. "25 मिनट देरी" is something you can act on; a
  // percentage or a bare number is not.
  const lateText = (m: number) =>
    m === 0 ? 'समय पर चल रही है' : `${m} मिनट देरी से`;

  return (
    <Screen title="ट्रेन कहाँ है?" root>
      <Card>
        <Text style={styles.label}>ट्रेन नंबर</Text>
        <View style={styles.searchRow}>
          <TextInput
            value={input}
            onChangeText={(t) => setInput(t.replace(/\D/g, '').slice(0, 5))}
            keyboardType="number-pad"
            placeholder="11021"
            placeholderTextColor={Colors.inkMuted}
            style={styles.input}
          />
          <Pressable
            onPress={() => input.length === 5 && setTrainNo(input)}
            style={[styles.go, input.length !== 5 && styles.goOff]}
          >
            <Text style={styles.goText}>देखिए</Text>
          </Pressable>
        </View>
      </Card>

      <Async state={live} retry={live.retry}>
        {(data) =>
          'error' in data && (data as { error?: string }).error ? (
            <Text style={styles.muted}>यह ट्रेन नहीं मिली।</Text>
          ) : (
            <>
              <Card>
                <View style={styles.head}>
                  <Text style={styles.train} numberOfLines={1}>
                    {trainLabel(data)}
                  </Text>
                  <Pressable onPress={live.retry} hitSlop={8}>
                    <RefreshCw size={18} color={Colors.primary} />
                  </Pressable>
                </View>
                <Pill
                  text={lateText(data.late_minutes)}
                  tone={data.late_minutes === 0 ? 'green' : data.late_minutes > 20 ? 'red' : 'yellow'}
                />
              </Card>

              <Card>
                {data.stations.map((st, i) => {
                  const last = i === data.stations.length - 1;
                  const dot =
                    st.state === 'passed'
                      ? Colors.inkMuted
                      : st.state === 'current'
                        ? Colors.blue
                        : Colors.border;
                  return (
                    <View key={st.code} style={styles.stop}>
                      <View style={styles.rail}>
                        <View
                          style={[
                            styles.dot,
                            { backgroundColor: dot },
                            st.state === 'current' && styles.dotNow,
                          ]}
                        />
                        {!last && <View style={styles.line} />}
                      </View>
                      <View style={styles.stopBody}>
                        <Text
                          style={[styles.stopName, st.state === 'upcoming' && styles.dim]}
                          numberOfLines={1}
                        >
                          {st.local ?? st.name}{' '}
                          <Text style={styles.code}>({st.code})</Text>
                        </Text>
                        <Text style={styles.times}>
                          {st.scheduled}
                          {st.expected !== st.scheduled ? ` → ${st.expected}` : ''}
                        </Text>
                        {st.state === 'current' && (
                          <Inset style={styles.hereBox}>
                            <Text style={styles.here}>ट्रेन अभी यहाँ है</Text>
                          </Inset>
                        )}
                      </View>
                    </View>
                  );
                })}
              </Card>
            </>
          )
        }
      </Async>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: Typography.medium, fontSize: 14, color: Colors.inkSecondary },
  searchRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    height: Sizes.input,
    borderRadius: Radii.inset,
    backgroundColor: Colors.inset,
    paddingHorizontal: 14,
    fontFamily: Typography.semiBold,
    fontSize: 18,
    color: Colors.ink,
    letterSpacing: 1,
  },
  go: {
    height: Sizes.input,
    paddingHorizontal: 22,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goOff: { opacity: 0.4 },
  goText: { fontFamily: Typography.semiBold, fontSize: 16, color: '#FFFFFF' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  train: { flex: 1, fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink },
  stop: { flexDirection: 'row', gap: 12 },
  rail: { alignItems: 'center', width: 18 },
  dot: { width: 12, height: 12, borderRadius: 999, marginTop: 4 },
  dotNow: { width: 16, height: 16, borderWidth: 4, borderColor: Colors.primaryTint },
  line: { flex: 1, width: 2, backgroundColor: Colors.border, marginVertical: 2 },
  stopBody: { flex: 1, paddingBottom: 14, gap: 2 },
  stopName: { fontFamily: Typography.semiBold, fontSize: 16, color: Colors.ink },
  code: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkMuted },
  times: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkSecondary },
  dim: { color: Colors.inkMuted },
  hereBox: { marginTop: 6, paddingVertical: 8 },
  here: { fontFamily: Typography.semiBold, fontSize: 14, color: Colors.primary },
  muted: { fontFamily: Typography.regular, fontSize: 15, color: Colors.inkMuted, padding: 16 },
});
