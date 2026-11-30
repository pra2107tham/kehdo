// PNR स्थिति — the ten digits printed on the ticket, and what they mean now.
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { Volume2 } from 'lucide-react-native';
import { fetchPnr, type Ticket } from '../src/api';
import { Card, Inset, Pill, Row, Screen } from '../src/ui/kit';
import { niceDate, routeLabel, trainLabel } from '../src/format';
import { usePrefs } from '../src/prefs';
import { t } from '../src/i18n';
import { Colors, Radii, Sizes, Typography, type ToneName } from '../src/theme/tokens';

const TONE: Record<string, ToneName> = {
  CONFIRMED: 'green',
  confirmed: 'green',
  RAC: 'yellow',
  WAITLIST: 'red',
  CANCELLED: 'red',
};
const LABEL: Record<string, string> = {
  CONFIRMED: 'कन्फर्म',
  confirmed: 'कन्फर्म',
  RAC: 'RAC',
  WAITLIST: 'प्रतीक्षा सूची',
  CANCELLED: 'रद्द',
};

export default function PnrScreen() {
  const { lang, voiceReplies, speechRate } = usePrefs();
  const { pnr: pnrParam } = useLocalSearchParams<{ pnr?: string }>();
  const c = t(lang);
  const [pnr, setPnr] = useState(pnrParam || '8412330071');
  const [result, setResult] = useState<Ticket | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const look = async (targetPnr?: string) => {
    const q = targetPnr || pnr;
    if (q.length !== 10) {
      setError('पीएनआर दस अंकों का होता है।');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const r = await fetchPnr(q);
      if ((r as { error?: string }).error || !r.status) {
        setResult(null);
        setError('यह पीएनआर नहीं मिला। अंक दोबारा देखिए।');
      } else {
        setResult(r);
        if (voiceReplies) {
          Speech.stop();
          Speech.speak(
            `${LABEL[r.status] ?? r.status}। ${r.name}, ${r.from_code} से ${r.to_code}।`,
            { language: lang === 'mr' ? 'mr-IN' : 'hi-IN', rate: speechRate }
          );
        }
      }
    } catch {
      setError('अभी जानकारी नहीं मिल पाई। फिर कोशिश कीजिए।');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (pnr.length === 10) {
      void look(pnr);
    }
  }, []);

  return (
    <Screen title={c.pnr} hint="बोलकर कहें: “मेरा पीएनआर चेक करो”">
      <Card>
        <Text style={styles.label}>पीएनआर नंबर</Text>
        <TextInput
          value={pnr}
          onChangeText={(v) => setPnr(v.replace(/\D/g, '').slice(0, 10))}
          keyboardType="number-pad"
          placeholder="8412330071"
          placeholderTextColor={Colors.inkMuted}
          style={styles.input}
        />
        <Pressable
          onPress={() => void look()}
          disabled={busy}
          style={[styles.go, (pnr.length !== 10 || busy) && styles.goOff]}
        >
          <Text style={styles.goText}>{busy ? 'देख रहे हैं…' : 'स्थिति देखिए'}</Text>
        </Pressable>
        {!!error && <Text style={styles.error}>{error}</Text>}
      </Card>

      {result && (
        <Card delay={60}>
          <View style={styles.head}>
            <Text style={styles.train} numberOfLines={1}>
              {trainLabel(result)}
            </Text>
            <Pill text={LABEL[result.status] ?? result.status} tone={TONE[result.status] ?? 'blue'} />
          </View>
          <Inset>
            <Row label="पीएनआर" value={result.pnr} />
            <Row label="रास्ता" value={routeLabel(result)} />
            <Row label="तारीख़" value={niceDate(result.date)} />
            <Row label="क्लास" value={result.travel_class} />
            {!!result.coach && <Row label="कोच" value={result.coach} />}
            {!!result.berths?.length && <Row label="बर्थ" value={result.berths.join(', ')} />}
          </Inset>
          {!!result.passengers?.length && (
            <Inset>
              {result.passengers.map((p) => (
                <Row key={p.name} label={p.name} value={`${p.age} वर्ष`} />
              ))}
            </Inset>
          )}
          <Pressable
            style={styles.listen}
            onPress={() =>
              Speech.speak(
                `${LABEL[result.status] ?? result.status}। ${result.name}। ${result.from_code} से ${result.to_code}।`,
                { language: lang === 'mr' ? 'mr-IN' : 'hi-IN', rate: speechRate }
              )
            }
          >
            <Volume2 size={18} color={Colors.primary} />
            <Text style={styles.listenText}>{c.listen}</Text>
          </Pressable>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: Typography.medium, fontSize: 14, color: Colors.inkSecondary },
  input: {
    height: 58, borderRadius: Radii.inset, backgroundColor: Colors.inset, paddingHorizontal: 16,
    fontFamily: Typography.bold, fontSize: 24, color: Colors.ink, letterSpacing: 3,
  },
  go: {
    height: Sizes.control, borderRadius: Radii.pill, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  goOff: { opacity: 0.45 },
  goText: { fontFamily: Typography.semiBold, fontSize: 16, color: '#FFFFFF' },
  error: { fontFamily: Typography.medium, fontSize: 14, color: Colors.redText },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  train: { flex: 1, fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink },
  listen: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 4 },
  listenText: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.primary },
});
