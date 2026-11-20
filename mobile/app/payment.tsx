// S7 Payment. Reached from the voice conversation, which stays mounted
// underneath: paying hands the result back through paymentBridge and returns
// to the same conversation, rather than starting a new one.
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ArrowLeft, ShieldCheck } from 'lucide-react-native';
import { Colors, Radii, Sizes, Typography } from '../src/theme/tokens';
import { paymentCancelled, paymentSucceeded } from '../src/voice/paymentBridge';
import { useBooking, total } from '../src/booking';
import { rupees } from '../src/format';

const BASE = (process.env.EXPO_PUBLIC_GATEWAY_URL ?? 'ws://localhost:8000').replace(/^ws/, 'http');

export default function PaymentScreen() {
  const router = useRouter();
  const { review } = useLocalSearchParams<{ review?: string }>();
  const [status, setStatus] = useState<'idle' | 'processing'>('idle');
  const [failed, setFailed] = useState('');
  const { draft, reset } = useBooking();

  // Two ways in. From the conversation, the agent already has the booking and
  // the review line it wrote; the amount inside it is the one the booking tool
  // quoted. From the tap flow, this screen books it itself.
  const byVoice = !!review;
  const amount = byVoice
    ? (review?.match(/₹\s?[\d,]+/)?.[0] ?? null)
    : draft.travelClass
      ? rupees(total(draft))
      : null;

  const pay = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setStatus('processing');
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
      const r = await fetch(`${BASE}/api/book`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          train_no: draft.train?.train_no,
          date: draft.date,
          travel_class: draft.travelClass?.code,
          passengers: draft.passengers.map((p) => ({
            name: p.name,
            age: p.age,
            gender: p.gender,
          })),
        }),
      }).then((x) => x.json());

      // Booked only when the service says so and hands back a PNR.
      if (!r.pnr) {
        setFailed(r.error ?? 'बुकिंग पूरी नहीं हो पाई। पैसा नहीं कटा है।');
        setStatus('idle');
        return;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      reset();
      router.replace({ pathname: '/ticket', params: { pnr: r.pnr } });
    } catch {
      setFailed('बुकिंग नहीं हो पाई। पैसा नहीं कटा है। फिर कोशिश कीजिए।');
      setStatus('idle');
    }
  };

  const cancel = () => {
    if (byVoice) paymentCancelled();
    router.back();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={cancel} hitSlop={12} style={styles.iconBtn}>
          <ArrowLeft size={22} color={Colors.ink} />
        </Pressable>
        <Text style={styles.topTitle}>भुगतान</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {!!review && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>आपकी बुकिंग</Text>
            <Text style={styles.review}>{review}</Text>
          </View>
        )}

        {!!amount && (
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
          <Text style={styles.safeText}>
            यह डेमो है — असली पैसा नहीं कटेगा।
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {status === 'processing' ? (
          <View style={styles.processing}>
            <ActivityIndicator size="large" color={Colors.blue} />
            <Text style={styles.processingText}>Google Pay से भुगतान हो रहा है…</Text>
          </View>
        ) : (
          <>
            <Pressable onPress={pay} style={styles.payBtn}>
              <Text style={styles.payBtnText}>
                {amount ? `${amount} का भुगतान कीजिए` : 'भुगतान कीजिए'}
              </Text>
            </Pressable>
            <Pressable onPress={cancel} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>
                {byVoice ? 'अभी नहीं, बातचीत पर वापस जाइए' : 'अभी नहीं'}
              </Text>
            </Pressable>
          </>
        )}
      </View>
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
  topTitle: { fontFamily: Typography.bold, fontSize: 18, color: Colors.ink },
  body: { padding: 20, gap: 12 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    gap: 8,
  },
  cardTitle: { fontFamily: Typography.bold, fontSize: 16, color: Colors.ink },
  review: {
    fontFamily: Typography.regular,
    fontSize: 15,
    lineHeight: 25,
    color: Colors.inkSecondary,
  },
  totalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.blueTint,
    borderRadius: Radii.card,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  totalLabel: { fontFamily: Typography.bold, fontSize: 16, color: Colors.ink },
  totalVal: { fontFamily: Typography.bold, fontSize: 26, color: Colors.blue },
  failedBox: {
    backgroundColor: Colors.redTint,
    borderRadius: Radii.tile,
    padding: 14,
  },
  failedText: { fontFamily: Typography.medium, fontSize: 15, color: Colors.redText, lineHeight: 22 },
  safeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  safeText: { flex: 1, fontFamily: Typography.medium, fontSize: 13, color: Colors.inkSecondary },
  footer: { paddingHorizontal: 20, paddingBottom: 16, gap: 10 },
  payBtn: {
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payBtnText: { fontFamily: Typography.bold, fontSize: 17, color: '#FFFFFF' },
  cancelBtn: { height: Sizes.controlSm, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.inkSecondary },
  processing: { alignItems: 'center', gap: 10, paddingVertical: 20 },
  processingText: { fontFamily: Typography.medium, fontSize: 15, color: Colors.inkSecondary },
});
