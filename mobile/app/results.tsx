// S3 Trains — real search results for the journey in the draft.
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { searchTrains, type Train } from '../src/api';
import { useAsync } from '../src/ui/useAsync';
import { Async, Card, Inset, Screen } from '../src/ui/kit';
import { useBooking } from '../src/booking';
import { niceDate, niceDuration, rupees, trainLabel } from '../src/format';
import { Colors, Radii, Typography, type ToneName } from '../src/theme/tokens';
import { DottedRouteRail } from '../src/components/DottedRouteRail';
import { ToneStrip } from '../src/components/ToneStrip';
import { SamjhaoSheet, type SamjhaoTopic } from '../src/components/SamjhaoSheet';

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

const topicFor = (a: string): SamjhaoTopic =>
  a.includes('RAC') ? 'RAC' : a.startsWith('waiting list') ? 'WL' : 'CLASS';

export default function ResultsScreen() {
  const router = useRouter();
  const { draft, set } = useBooking();
  const [topic, setTopic] = useState<SamjhaoTopic | null>(null);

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
                {/* Train Name & Info Link */}
                <View style={styles.head}>
                  <Text style={styles.name} numberOfLines={1}>
                    {trainLabel(t)}
                  </Text>
                  <Pressable
                    style={styles.infoLink}
                    hitSlop={8}
                    onPress={() =>
                      router.push({ pathname: '/train/[no]', params: { no: t.train_no } })
                    }
                  >
                    <Text style={styles.infoLinkText}>जानकारी</Text>
                    <ChevronRight size={14} color={Colors.primary} />
                  </Pressable>
                </View>

                {/* Route Visualizer Rail */}
                <Inset style={styles.insetMargin}>
                  <DottedRouteRail
                    fromName={t.from_code}
                    fromCode={t.from_code}
                    toName={t.to_code}
                    toCode={t.to_code}
                    dep={t.dep}
                    arr={t.arr}
                    duration={niceDuration(t.duration)}
                  />
                </Inset>

                {/* Available Classes Chips */}
                <View style={styles.classesRow}>
                  {t.classes.map((c) => (
                    <View key={c.code} style={styles.classChip}>
                      <Text style={styles.classChipText}>{c.code}</Text>
                    </View>
                  ))}
                </View>

                {/* Availability Tone Strip */}
                <ToneStrip
                  text={availText(cheapest.availability)}
                  tone={toneFor(cheapest.availability)}
                  onExplain={() => setTopic(topicFor(cheapest.availability))}
                />

                {/* Fare and Select CTA */}
                <View style={styles.foot}>
                  <View>
                    <Text style={styles.fareLabel}>शुरुआती किराया</Text>
                    <Text style={styles.fare}>{rupees(cheapest.fare)} से</Text>
                  </View>
                  <View style={styles.pickBtn}>
                    <Text style={styles.pickBtnText}>चुनिए</Text>
                    <ChevronRight size={16} color="#FFFFFF" />
                  </View>
                </View>
              </Card>
            );
          })
        }
      </Async>

      <SamjhaoSheet
        visible={topic !== null}
        initialTopic={topic ?? 'CLASS'}
        onClose={() => setTopic(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  sub: {
    fontFamily: Typography.regular,
    fontSize: 15,
    color: Colors.inkSecondary,
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: {
    flex: 1,
    fontFamily: Typography.semiBold,
    fontSize: 17,
    color: Colors.ink,
  },
  infoLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primaryTint,
  },
  infoLinkText: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
    color: Colors.primary,
  },
  insetMargin: {
    marginVertical: 4,
  },
  classesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: 4,
  },
  classChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.tile,
    backgroundColor: Colors.inset,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  classChipText: {
    fontFamily: Typography.latinSemiBold,
    fontSize: 12,
    color: Colors.inkSecondary,
  },
  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  fareLabel: {
    fontFamily: Typography.regular,
    fontSize: 12,
    color: Colors.inkMuted,
  },
  fare: {
    fontFamily: Typography.latinBold,
    fontSize: 19,
    color: Colors.ink,
  },
  pickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  pickBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  emptyTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 17,
    color: Colors.ink,
  },
  emptyBody: {
    fontFamily: Typography.regular,
    fontSize: 15,
    color: Colors.inkSecondary,
    lineHeight: 23,
  },
});
