// S4 Class and fare — the real classes on the train the user picked, with
// the words the tool used for availability, never a number we invented.
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, Circle, HelpCircle } from 'lucide-react-native';
import { Button, Card, Screen } from '../src/ui/kit';
import { useBooking } from '../src/booking';
import { availText, toneFor } from './results';
import { niceDate, niceDuration, rupees, trainLabel } from '../src/format';
import { SamjhaoSheet, type SamjhaoTopic } from '../src/components/SamjhaoSheet';
import { DottedRouteRail } from '../src/components/DottedRouteRail';
import { ToneStrip } from '../src/components/ToneStrip';
import { Colors, Radii, Typography } from '../src/theme/tokens';

const topicFor = (a: string): SamjhaoTopic =>
  a.includes('RAC') ? 'RAC' : a.startsWith('waiting list') ? 'WL' : 'CLASS';

export default function ClassDetailScreen() {
  const router = useRouter();
  const { draft, set } = useBooking();
  const [topic, setTopic] = useState<SamjhaoTopic | null>(null);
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
      {/* Train Route Summary Card */}
      <Card>
        <Text style={styles.trainName}>{trainLabel(train)}</Text>
        <Text style={styles.trainDate}>{niceDate(draft.date, false)}</Text>
        <View style={styles.railBox}>
          <DottedRouteRail
            fromName={train.from_code}
            fromCode={train.from_code}
            toName={train.to_code}
            toCode={train.to_code}
            dep={train.dep}
            arr={train.arr}
            duration={niceDuration(train.duration)}
          />
        </View>
      </Card>

      {/* Selectable Class Cards */}
      <Text style={styles.sectionHeader}>उपलब्ध क्लास चुनें</Text>
      {train.classes.map((cl, i) => {
        const chosen = draft.travelClass?.code === cl.code;
        return (
          <Card
            key={cl.code}
            delay={i * 50}
            selected={chosen}
            onPress={() => set({ travelClass: cl })}
            style={chosen ? styles.cardChosen : undefined}
          >
            <View style={styles.classCardHeader}>
              <View style={styles.radioRow}>
                {chosen ? (
                  <CheckCircle2 size={22} color={Colors.primary} />
                ) : (
                  <Circle size={22} color={Colors.border} />
                )}
                <View style={styles.classInfo}>
                  <Text style={styles.className}>{cl.local || cl.label}</Text>
                  <Text style={styles.classCode}>{cl.code}</Text>
                </View>
              </View>
              <Text style={styles.fare}>{rupees(cl.fare)}</Text>
            </View>

            {/* Availability Tone Strip with Self-Explanation */}
            <ToneStrip
              text={availText(cl.availability)}
              tone={toneFor(cl.availability)}
              onExplain={() => setTopic(topicFor(cl.availability))}
            />
          </Card>
        );
      })}

      {/* General Class Guide Explainer */}
      <Pressable
        onPress={() => setTopic('CLASS')}
        style={styles.guideCard}
      >
        <HelpCircle size={20} color={Colors.primary} />
        <View style={styles.guideTextCol}>
          <Text style={styles.guideTitle}>समझाइए — ये क्लास क्या होती हैं?</Text>
          <Text style={styles.guideSub}>1A, 2A, 3A, SL में क्या अंतर है जाने</Text>
        </View>
      </Pressable>

      <SamjhaoSheet
        visible={topic !== null}
        initialTopic={topic ?? 'CLASS'}
        onClose={() => setTopic(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  trainName: {
    fontFamily: Typography.bold,
    fontSize: 18,
    color: Colors.ink,
  },
  trainDate: {
    fontFamily: Typography.regular,
    fontSize: 13,
    color: Colors.inkSecondary,
    marginBottom: 8,
  },
  railBox: {
    backgroundColor: Colors.inset,
    borderRadius: Radii.inset,
    padding: 12,
  },
  sectionHeader: {
    fontFamily: Typography.semiBold,
    fontSize: 15,
    color: Colors.inkSecondary,
    marginTop: 6,
    marginBottom: 2,
    paddingHorizontal: 4,
  },
  cardChosen: {
    borderColor: Colors.primary,
    backgroundColor: Colors.inset,
  },
  classCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  classInfo: {
    gap: 1,
  },
  className: {
    fontFamily: Typography.semiBold,
    fontSize: 17,
    color: Colors.ink,
  },
  classCode: {
    fontFamily: Typography.latinSemiBold,
    fontSize: 13,
    color: Colors.inkMuted,
  },
  fare: {
    fontFamily: Typography.latinBold,
    fontSize: 19,
    color: Colors.ink,
  },
  guideCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.primaryTint,
    borderRadius: Radii.card,
    padding: 14,
    marginVertical: 6,
  },
  guideTextCol: {
    flex: 1,
    gap: 2,
  },
  guideTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 15,
    color: Colors.primary,
  },
  guideSub: {
    fontFamily: Typography.regular,
    fontSize: 13,
    color: Colors.inkSecondary,
  },
  empty: {
    fontFamily: Typography.regular,
    fontSize: 16,
    color: Colors.inkSecondary,
    marginBottom: 12,
  },
});
