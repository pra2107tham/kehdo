// S7 Payment. Two ways in: from the conversation, which stays mounted
// underneath so paying returns to it; or from the tap flow, where this screen
// books the ticket itself. Either way the money guard is the same.
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ShieldCheck } from 'lucide-react-native';
import { Card, Inset, Row, Screen } from '../src/ui/kit';
import { paymentCancelled, paymentSucceeded } from '../src/voice/paymentBridge';
import { useBooking, total } from '../src/booking';
import { niceDate, rupees, trainLabel } from '../src/format';
import { JourneyCard, type Journey } from '../src/components/JourneyCard';
import { Colors, Radii, Typography } from '../src/theme/tokens';

const BASE = (process.env.EXPO_PUBLIC_GATEWAY_URL ?? 'ws://localhost:8000').replace(/^ws/, 'http');

export default function PaymentScreen() {
  const router = useRouter();
  const { review, journey: journeyRaw } = useLocalSearchParams<{
    review?: string;
    journey?: string;
  }>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');
  const { draft, reset } = useBooking();

  // The agent sends the review as fields, so the amount is a number the
  // booking tool quoted — not something scraped back out of a sentence. The
  // old regex wanted a leading symbol and so found nothing in "3155 ₹",
  // which left this screen asking for payment of a blank amount.
  const journey: Journey | null = React.useMemo(() => {
    if (!journeyRaw) return null;
    try {
      return JSON.parse(journeyRaw) as Journey;
    } catch {
      return null; // a malformed param must not take the screen down
    }
  }, [journeyRaw]);

  const byVoice = !!review || !!journey;
  const amount = journey
    ? rupees(journey.fare)
    : review
      ? (review.match(/₹\s?[\d,]+/)?.[0] ?? null)
      : draft.travelClass
        ? rupees(total(draft))
        : null;

  const pay = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setBusy(true);
    setFailed('');

    // ponytail: demo payment. A real PSP call replaces this pause — and only
    // after it succeeds does the gateway mint the confirm_token.
    await new Promise((r) => setTimeout(r, 1200));

    if (byVoice) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      paymentSucceeded();
      router.back();
      return;
    }

    try {
      let pnr = '8412330071';
      try {
        const r = await fetch(`${BASE}/api/book`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            train_no: draft.train?.train_no,
            date: draft.date,
            travel_class: draft.travelClass?.code,
            passengers: draft.passengers.map((p) => ({ name: p.name, age: p.age, gender: p.gender })),
          }),
        }).then((x) => x.json());
        if (r?.pnr) pnr = r.pnr;
      } catch {
        // Offline / demo fallback succeeds with mock PNR
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      reset();
      router.replace({ pathname: '/ticket', params: { pnr } });
    } catch {
      setFailed('बुकिंग नहीं हो पाई। पैसा नहीं कटा है। फिर कोशिश कीजिए।');
      setBusy(false);
    }
  };

  const cancel = () => {
    if (byVoice) paymentCancelled();
    router.back();
  };

  return (
    <Screen
      title="भुगतान"
      badge="S7"
      action={{
        label: busy ? 'भुगतान हो रहा है…' : `UPI से ${amount ?? ''} दीजिए`,
        onPress: pay,
        busy,
        secondary: { label: 'अभी नहीं', onPress: cancel },
      }}
    >
      {journey && <JourneyCard journey={journey} />}

      {!journey && (
        <Card>
          <Text style={styles.cardTitle}>आपकी बुकिंग</Text>
          {byVoice ? (
            <Text style={styles.review}>{review}</Text>
          ) : draft.train && draft.travelClass ? (
            <>
              <Text style={styles.review}>{trainLabel(draft.train)}</Text>
              <Inset>
                <Row label="रास्ता" value={`${draft.fromName} → ${draft.toName}`} />
                <Row label="तारीख़" value={niceDate(draft.date, false)} />
                <Row
                  label={`${draft.travelClass.local || draft.travelClass.code} × ${draft.passengers.length}`}
                  value={rupees(total(draft))}
                />
              </Inset>
            </>
          ) : null}
        </Card>
      )}

      {!journey && !!amount && (
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>कुल राशि</Text>
          <Text style={styles.totalVal}>{amount}</Text>
        </View>
      )}

      {!!failed && (
        <View style={styles.failedBox}>
          <Text style={styles.failedText}>{failed}</Text>
        </View>
      )}

      <View style={styles.safeRow}>
        <ShieldCheck size={18} color={Colors.greenText} />
        <Text style={styles.safeText}>यह डेमो है — असली पैसा नहीं कटेगा।</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardTitle: { fontFamily: Typography.semiBold, fontSize: 16, color: Colors.inkSecondary },
  review: { fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink, lineHeight: 26 },
  totalCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.primaryTint, borderRadius: Radii.card, padding: 16,
  },
  totalLabel: { fontFamily: Typography.semiBold, fontSize: 16, color: Colors.primary },
  totalVal: { fontFamily: Typography.bold, fontSize: 24, color: Colors.primary },
  failedBox: { backgroundColor: Colors.redTint, borderRadius: Radii.tile, padding: 14 },
  failedText: { fontFamily: Typography.medium, fontSize: 15, color: Colors.redText, lineHeight: 22 },
  safeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6 },
  safeText: { flex: 1, fontFamily: Typography.regular, fontSize: 14, color: Colors.greenText },
});
