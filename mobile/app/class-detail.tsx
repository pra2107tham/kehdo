// S4 Class and fare detail — docs/04-screen-specs.md.
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { ArrowLeft, Check, HelpCircle } from 'lucide-react-native';
import { Colors, Radii, Sizes, Typography } from '../src/theme/tokens';
import { SamjhaoSheet, SamjhaoTopic } from '../src/components/SamjhaoSheet';
import { MOCK_TRAINS } from '../src/data/trains';

export default function ClassDetailScreen() {
  const router = useRouter();
  const { trainNo } = useLocalSearchParams<{ trainNo?: string }>();
  // Params keep the tapped train honest between S3 and S4. A shared booking store
  // replaces this once the agent owns the draft server-side.
  const train = MOCK_TRAINS.find((t) => t.no === trainNo) ?? MOCK_TRAINS[0];

  const [selected, setSelected] = useState(train.classes[0].code);
  const [topic, setTopic] = useState<SamjhaoTopic | null>(null);

  const chosen = train.classes.find((c) => c.code === selected) ?? train.classes[0];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.iconBtn}>
          <ArrowLeft size={22} color={Colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>क्लास चुनिए</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View entering={FadeInDown.duration(340)} style={styles.summaryCard}>
          <Text style={styles.trainName}>
            {train.no} · {train.name}
          </Text>
          <Text style={styles.route}>
            {train.fromName} ({train.fromCode}) → {train.toName} ({train.toCode})
          </Text>
          <Text style={styles.meta}>
            शनिवार, 21 नवंबर · {train.dep} → {train.arr} · {train.duration}
          </Text>
        </Animated.View>

        {train.classes.map((c, i) => {
          const active = c.code === selected;
          const tone =
            c.availability.kind === 'confirmed'
              ? { bg: Colors.greenTint, fg: Colors.greenText }
              : c.availability.kind === 'rac'
                ? { bg: Colors.yellowTint, fg: Colors.yellowText }
                : { bg: Colors.redTint, fg: Colors.red };
          return (
            <Animated.View key={c.code} entering={FadeInDown.delay(60 + i * 60).duration(340)}>
              <Pressable
                onPress={() => setSelected(c.code)}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                style={[styles.classCard, active && styles.classCardActive]}
              >
                <View style={styles.classHead}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.classLabel}>{c.label}</Text>
                    <Text style={styles.fare}>₹{c.fare.toLocaleString('en-IN')}</Text>
                  </View>
                  <View style={[styles.radio, active && styles.radioActive]}>
                    {active && <Check size={16} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                </View>

                <Pressable
                  onPress={() => setTopic(c.availability.topic)}
                  style={[styles.availRow, { backgroundColor: tone.bg }]}
                >
                  <Text style={[styles.availText, { color: tone.fg }]}>{c.availability.text}</Text>
                  <HelpCircle size={16} color={tone.fg} />
                </Pressable>
              </Pressable>
            </Animated.View>
          );
        })}

        <Pressable onPress={() => setTopic('CLASS')} style={styles.explainBtn}>
          <HelpCircle size={18} color={Colors.blue} />
          <Text style={styles.explainText}>समझाइए — ये क्लास क्या होती हैं?</Text>
        </Pressable>
      </ScrollView>

      <View style={styles.footer}>
        <View style={{ flex: 1 }}>
          <Text style={styles.footerLabel}>{chosen.code} · कुल</Text>
          <Text style={styles.footerFare}>₹{chosen.fare.toLocaleString('en-IN')}</Text>
        </View>
        <Pressable onPress={() => router.push('/passengers')} style={styles.cta}>
          <Text style={styles.ctaText}>आगे बढ़िए →</Text>
        </Pressable>
      </View>

      {topic && (
        <SamjhaoSheet key={topic} visible initialTopic={topic} onClose={() => setTopic(null)} />
      )}
    </SafeAreaView>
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
  topTitle: { fontFamily: Typography.bold, fontSize: 19, color: Colors.ink },
  scroll: { padding: 16, paddingBottom: 96 },
  summaryCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    marginBottom: Sizes.cardGap,
  },
  trainName: { fontFamily: Typography.bold, fontSize: 18, color: Colors.ink },
  route: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.blue, marginTop: 4 },
  meta: { fontFamily: Typography.regular, fontSize: 13, color: Colors.inkSecondary, marginTop: 4 },
  classCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    marginBottom: Sizes.cardGap,
  },
  classCardActive: { backgroundColor: Colors.blueTint },
  classHead: { flexDirection: 'row', alignItems: 'center' },
  classLabel: { fontFamily: Typography.semiBold, fontSize: 16, color: Colors.ink },
  fare: { fontFamily: Typography.bold, fontSize: 22, color: Colors.ink, marginTop: 4 },
  radio: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { backgroundColor: Colors.blue },
  availRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderRadius: Radii.tile,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 10,
  },
  availText: { flex: 1, fontFamily: Typography.semiBold, fontSize: 12, lineHeight: 17 },
  explainBtn: {
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  explainText: { fontFamily: Typography.semiBold, fontSize: 14, color: Colors.blue },
  footer: {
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
  footerLabel: { fontFamily: Typography.regular, fontSize: 13, color: Colors.inkSecondary },
  footerFare: { fontFamily: Typography.bold, fontSize: 22, color: Colors.ink },
  cta: {
    height: Sizes.control,
    paddingHorizontal: 28,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: { fontFamily: Typography.bold, fontSize: 17, color: '#FFFFFF' },
});
