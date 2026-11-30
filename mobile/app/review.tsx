// S6 Check and confirm — the last screen before money. Every figure here
// came from a tool; nothing on this screen is computed from a rule document.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { ShieldCheck, User, Volume2 } from 'lucide-react-native';
import { Button, Card, Inset, Pill, Row, Screen } from '../src/ui/kit';
import { useBooking, total } from '../src/booking';
import { niceDate, niceDuration, rupees, trainLabel } from '../src/format';
import { DottedRouteRail } from '../src/components/DottedRouteRail';
import { availText, toneFor } from './results';
import { Colors, Radii, Sizes, Typography } from '../src/theme/tokens';

export default function ReviewScreen() {
  const router = useRouter();
  const { draft } = useBooking();
  const { train, travelClass } = draft;

  if (!train || !travelClass || !draft.passengers.length) {
    return (
      <Screen title="जाँच व पुष्टि" badge="S6">
        <Card>
          <Text style={styles.body}>पहले ट्रेन, क्लास और यात्री चुनिए।</Text>
          <Button label="शुरू से" onPress={() => router.replace('/home')} />
        </Card>
      </Screen>
    );
  }

  const readReviewAloud = () => {
    Speech.stop();
    const count = draft.passengers.length;
    Speech.speak(
      `${train.name}, ${draft.fromName || train.from_code} से ${draft.toName || train.to_code}। ` +
        `तारीख ${niceDate(draft.date)}। क्लास ${travelClass.local || travelClass.code}। ` +
        `${count} यात्रियों का कुल किराया ${total(draft)} रुपये है।`,
      { language: 'hi-IN', rate: 0.92 }
    );
  };

  return (
    <Screen
      title="जाँच व पुष्टि"
      badge="S6"
      action={{
        label: `हाँ, बुक कीजिए · ${rupees(total(draft))}`,
        tone: 'go',
        onPress: () => router.push('/otp'),
        secondary: { label: 'बदलिए', onPress: () => router.back() },
      }}
    >
      {/* Route & Train Summary Card */}
      <Card>
        <View style={styles.trainHeader}>
          <Text style={styles.name} numberOfLines={1}>
            {trainLabel(train)}
          </Text>
          <Pill
            text={availText(travelClass.availability)}
            tone={toneFor(travelClass.availability)}
          />
        </View>

        <Inset style={styles.railInset}>
          <DottedRouteRail
            fromName={draft.fromName || train.from_code}
            fromCode={train.from_code}
            toName={draft.toName || train.to_code}
            toCode={train.to_code}
            dep={train.dep}
            arr={train.arr}
            duration={niceDuration(train.duration)}
          />
        </Inset>

        <View style={styles.trainMetaRow}>
          <Text style={styles.metaLabel}>तारीख़: {niceDate(draft.date)}</Text>
          <Text style={styles.metaLabel}>
            क्लास: {travelClass.local || travelClass.label} ({travelClass.code})
          </Text>
        </View>
      </Card>

      {/* Voice Read Aloud Button */}
      <Pressable onPress={readReviewAloud} style={styles.speakBtn}>
        <Volume2 size={18} color={Colors.primary} />
        <Text style={styles.speakBtnText}>पूरा ब्योरा सुनकर परखें</Text>
      </Pressable>

      {/* Passengers Card */}
      <Card>
        <Text style={styles.section}>यात्री ({draft.passengers.length})</Text>
        {draft.passengers.map((p) => (
          <View key={p.id} style={styles.passengerRow}>
            <View style={styles.passengerAvatar}>
              <User size={16} color={Colors.primary} />
            </View>
            <View style={styles.passengerInfo}>
              <Text style={styles.passengerName}>{p.local || p.name}</Text>
              <Text style={styles.passengerAge}>{p.age} वर्ष</Text>
            </View>
          </View>
        ))}
      </Card>

      {/* Fare Breakdown Card */}
      <Card>
        <Text style={styles.section}>किराया विवरण</Text>
        <Inset>
          <Row
            label={`टिकट किराया (${draft.passengers.length} × ${rupees(travelClass.fare)})`}
            value={rupees(travelClass.fare * draft.passengers.length)}
          />
          <Row label="आईआरसीटीसी सुविधा शुल्क" value="₹0 (डेमो)" />
        </Inset>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>कुल राशि</Text>
          <Text style={styles.total}>{rupees(total(draft))}</Text>
        </View>
      </Card>

      {/* Trust & Safety Guard */}
      <View style={styles.safe}>
        <ShieldCheck size={20} color={Colors.greenText} />
        <Text style={styles.safeText}>
          पैसा तभी कटेगा जब आप नीचे हरी बटन से पुष्टि करेंगी।
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  trainHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  name: {
    flex: 1,
    fontFamily: Typography.bold,
    fontSize: 18,
    color: Colors.ink,
  },
  railInset: {
    marginVertical: 4,
    padding: 12,
  },
  trainMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  metaLabel: {
    fontFamily: Typography.medium,
    fontSize: 13,
    color: Colors.inkSecondary,
  },
  speakBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: Sizes.controlSm,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primaryTint,
    marginVertical: 2,
  },
  speakBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
    color: Colors.primary,
  },
  section: {
    fontFamily: Typography.semiBold,
    fontSize: 15,
    color: Colors.inkSecondary,
    marginBottom: 8,
  },
  passengerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  passengerAvatar: {
    width: 32,
    height: 32,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passengerInfo: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  passengerName: {
    fontFamily: Typography.semiBold,
    fontSize: 16,
    color: Colors.ink,
  },
  passengerAge: {
    fontFamily: Typography.regular,
    fontSize: 14,
    color: Colors.inkSecondary,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 6,
  },
  totalLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 16,
    color: Colors.ink,
  },
  total: {
    fontFamily: Typography.latinBold,
    fontSize: 24,
    color: Colors.primary,
  },
  safe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  safeText: {
    flex: 1,
    fontFamily: Typography.regular,
    fontSize: 14,
    color: Colors.greenText,
    lineHeight: 21,
  },
  body: {
    fontFamily: Typography.regular,
    fontSize: 16,
    color: Colors.inkSecondary,
  },
});
