// S3 Train results — docs/04-screen-specs.md.
// Availability is always plain words, never a percentage chance (we have no such data).
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { ArrowLeft, HelpCircle, Pencil } from 'lucide-react-native';
import { Colors, Radii, Sizes, Typography } from '../src/theme/tokens';
import { SamjhaoSheet, SamjhaoTopic } from '../src/components/SamjhaoSheet';
import {
  MOCK_TRAINS,
  TIME_BUCKETS,
  TimeBucket,
  cheapestFare,
  filterTrains,
} from '../src/data/trains';

export default function ResultsScreen() {
  const router = useRouter();
  const [bucket, setBucket] = useState<TimeBucket | null>(null);
  const [topic, setTopic] = useState<SamjhaoTopic | null>(null);

  const trains = filterTrains(MOCK_TRAINS, bucket);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.iconBtn}>
          <ArrowLeft size={22} color={Colors.ink} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.route}>मुंबई → तिरुपति</Text>
          <Text style={styles.date}>शनिवार, 21 नवंबर · सभी मुंबई स्टेशन</Text>
        </View>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.iconBtn}>
          <Pencil size={18} color={Colors.blue} />
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {/* Labels carry no counts so all five chips fit the width without scrolling. */}
        <Chip label="सभी" active={bucket === null} onPress={() => setBucket(null)} />
        {TIME_BUCKETS.map((b) => (
          <Chip
            key={b}
            label={b}
            active={bucket === b}
            onPress={() => setBucket(bucket === b ? null : b)}
          />
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.scroll}>
        {trains.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>इस समय कोई ट्रेन नहीं</Text>
            <Text style={styles.emptyText}>कोई दूसरा समय चुनिए या अगले दिन देखिए।</Text>
            <Pressable onPress={() => setBucket(null)} style={styles.emptyBtn}>
              <Text style={styles.emptyBtnText}>सभी ट्रेनें दिखाइए</Text>
            </Pressable>
          </View>
        ) : (
          trains.map((t, i) => {
            const best = t.classes[0].availability;
            const tone =
              best.kind === 'confirmed'
                ? { bg: Colors.greenTint, fg: Colors.greenText }
                : best.kind === 'rac'
                  ? { bg: Colors.yellowTint, fg: Colors.yellowText }
                  : { bg: Colors.redTint, fg: Colors.red };
            return (
              <Animated.View key={t.no} entering={FadeInDown.delay(i * 60).duration(340)}>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/class-detail',
                      params: { trainNo: t.no, trainName: t.name },
                    })
                  }
                  style={styles.card}
                >
                  <View style={styles.nameRow}>
                    <Text style={styles.trainName} numberOfLines={1}>
                      {t.no} · {t.name}
                    </Text>
                    <Text style={styles.fareFrom}>
                      ₹{cheapestFare(t).toLocaleString('en-IN')} से
                    </Text>
                  </View>

                  <View style={styles.timeRow}>
                    <View>
                      <Text style={styles.time}>{t.dep}</Text>
                      <Text style={styles.station}>{t.fromName}</Text>
                    </View>
                    <View style={styles.durationWrap}>
                      <Text style={styles.duration}>{t.duration}</Text>
                      <View style={styles.line} />
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.time}>{t.arr}</Text>
                      <Text style={styles.station}>{t.toName}</Text>
                    </View>
                  </View>

                  <View style={styles.bottomRow}>
                    <Text style={styles.classText}>
                      {t.classes.map((c) => c.code).join(' · ')}
                    </Text>
                    <Pressable
                      onPress={() => setTopic(best.topic)}
                      style={[styles.availRow, { backgroundColor: tone.bg }]}
                    >
                      <Text style={[styles.availText, { color: tone.fg }]} numberOfLines={2}>
                        {best.text}
                      </Text>
                      <HelpCircle size={14} color={tone.fg} />
                    </Pressable>
                  </View>
                </Pressable>
              </Animated.View>
            );
          })
        )}
      </ScrollView>

      {/* key remounts the sheet so a different chip opens on its own topic */}
      {topic && (
        <SamjhaoSheet key={topic} visible initialTopic={topic} onClose={() => setTopic(null)} />
      )}
    </SafeAreaView>
  );
}

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  iconBtn: {
    width: Sizes.controlSm,
    height: Sizes.controlSm,
    borderRadius: Sizes.controlSm / 2,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  route: { fontFamily: Typography.bold, fontSize: 18, color: Colors.ink },
  date: { fontFamily: Typography.regular, fontSize: 13, color: Colors.inkSecondary, marginTop: 2 },
  filters: { paddingHorizontal: 16, paddingBottom: 8, gap: 6 },
  chip: {
    height: Sizes.controlSm,
    paddingHorizontal: 14,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: Colors.blueTint },
  chipText: { fontFamily: Typography.semiBold, fontSize: 14, color: Colors.inkSecondary },
  chipTextActive: { color: Colors.blue },
  scroll: { paddingHorizontal: 16, paddingBottom: 16 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    marginBottom: Sizes.cardGap,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  trainName: { flex: 1, fontFamily: Typography.bold, fontSize: 15, color: Colors.ink },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  time: { fontFamily: Typography.bold, fontSize: 18, color: Colors.ink },
  station: { fontFamily: Typography.regular, fontSize: 12, color: Colors.inkSecondary, marginTop: 2 },
  durationWrap: { flex: 1, alignItems: 'center', paddingHorizontal: 12 },
  duration: { fontFamily: Typography.medium, fontSize: 12, color: Colors.inkMuted, marginBottom: 4 },
  line: { height: 2, alignSelf: 'stretch', backgroundColor: Colors.surfaceMuted, borderRadius: 1 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  classText: { fontFamily: Typography.semiBold, fontSize: 13, color: Colors.inkSecondary },
  fareFrom: { fontFamily: Typography.bold, fontSize: 16, color: Colors.ink },
  availRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderRadius: Radii.tile,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  availText: { flex: 1, fontFamily: Typography.semiBold, fontSize: 12, lineHeight: 17 },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontFamily: Typography.bold, fontSize: 18, color: Colors.ink },
  emptyText: {
    fontFamily: Typography.regular,
    fontSize: 14,
    color: Colors.inkSecondary,
    textAlign: 'center',
  },
  emptyBtn: {
    height: Sizes.control,
    paddingHorizontal: 24,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blueTint,
    justifyContent: 'center',
    marginTop: 8,
  },
  emptyBtnText: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.blue },
});
