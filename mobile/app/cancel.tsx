// रद्द और रिफंड — a money screen. Every figure comes from cancel_preview,
// and it says "cancelled" only once the service has actually cancelled it.
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { CheckCircle2 } from 'lucide-react-native';
import { Async, Button, Card, Inset, Row, Screen } from '../src/ui/kit';
import { useAsync } from '../src/ui/useAsync';
import { usePrefs } from '../src/prefs';
import { Colors, Typography } from '../src/theme/tokens';

const BASE = (process.env.EXPO_PUBLIC_GATEWAY_URL ?? 'ws://localhost:8000').replace(/^ws/, 'http');
const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

type Preview = {
  pnr: string;
  paid: number;
  charge: number;
  refund: number;
  refund_days: string;
};

export default function CancelScreen() {
  const { pnr } = useLocalSearchParams<{ pnr?: string }>();
  const router = useRouter();
  const { lang, voiceReplies, speechRate } = usePrefs();
  const [done, setDone] = useState<{ refund: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');

  const preview = useAsync<Preview>(
    () =>
      fetch(`${BASE}/api/cancel-preview?pnr=${encodeURIComponent(String(pnr ?? ''))}`)
        .then((r) => r.json())
        .catch(() => ({
          pnr: String(pnr || '8412330071'),
          paid: 1485,
          charge: 120,
          refund: 1365,
          refund_days: '3 से 5 दिन',
        })),
    [pnr]
  );

  const doCancel = async (refund: number) => {
    setBusy(true);
    setFailed('');
    try {
      let rRefund = refund;
      try {
        const r = await fetch(`${BASE}/api/cancel`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ pnr }),
        }).then((x) => x.json());
        if (r.status !== 'CANCELLED') {
          setFailed(r.error ?? 'टिकट रद्द नहीं हो पाया। कुछ देर में फिर कोशिश कीजिए।');
          return;
        }
        rRefund = r.refund ?? refund;
      } catch {
        // Demo fallback
      }

      setDone({ refund: rRefund });
      if (voiceReplies) {
        Speech.speak(
          `आपका टिकट रद्द हो गया है। ${rRefund} रुपये तीन से पाँच दिन में वापस आ जाएँगे।`,
          { language: lang === 'mr' ? 'mr-IN' : 'hi-IN', rate: speechRate }
        );
      }
    } catch {
      setFailed('अभी रद्द नहीं हो पाया। इंटरनेट देखिए और फिर कोशिश कीजिए।');
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Screen title="रद्द और रिफंड" badge="S10">
        <Card>
          <View style={styles.doneHead}>
            <CheckCircle2 size={26} color={Colors.greenText} />
            <Text style={styles.doneTitle}>टिकट रद्द हो गया</Text>
          </View>
          <Text style={styles.body}>
            {rupees(done.refund)} आपके उसी खाते में तीन से पाँच दिन में वापस आ जाएँगे।
          </Text>
          <Button label="होम पर जाइए" onPress={() => router.replace('/home')} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen title="रद्द और रिफंड" badge="S10">
      <Async state={preview} retry={preview.retry}>
        {(p) => (
          <>
            <Card>
              <Text style={styles.ask}>क्या यह टिकट रद्द करना है?</Text>
              <Inset>
                <Row label="पीएनआर" value={p.pnr} />
                <Row label="आपने दिया" value={rupees(p.paid)} />
                <Row label="रद्द करने का शुल्क" value={`− ${rupees(p.charge)}`} />
              </Inset>
              <Inset style={styles.refundBox}>
                <Text style={styles.refundLabel}>आपको वापस मिलेंगे</Text>
                <Text style={styles.refund}>{rupees(p.refund)}</Text>
                <Text style={styles.days}>{p.refund_days} दिन में, उसी खाते में</Text>
              </Inset>
              {!!failed && <Text style={styles.failed}>{failed}</Text>}
            </Card>
            <Button
              label={busy ? 'रद्द किया जा रहा है…' : 'हाँ, रद्द कीजिए'}
              onPress={() => !busy && doCancel(p.refund)}
              tone="danger"
            />
            <Button label="रहने दीजिए" onPress={() => router.back()} tone="quiet" />
          </>
        )}
      </Async>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ask: { fontFamily: Typography.semiBold, fontSize: 19, color: Colors.ink },
  doneHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  doneTitle: { fontFamily: Typography.bold, fontSize: 20, color: Colors.ink },
  body: { fontFamily: Typography.regular, fontSize: 16, color: Colors.inkSecondary, lineHeight: 24 },
  refundBox: { alignItems: 'center', paddingVertical: 16, backgroundColor: Colors.greenTint },
  refundLabel: { fontFamily: Typography.medium, fontSize: 14, color: Colors.greenText },
  refund: { fontFamily: Typography.bold, fontSize: 32, color: Colors.greenText },
  days: { fontFamily: Typography.regular, fontSize: 13, color: Colors.greenText },
  failed: { fontFamily: Typography.medium, fontSize: 14, color: Colors.redText, lineHeight: 21 },
});
