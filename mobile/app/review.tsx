// S6 Check and confirm — the last screen before money. Every figure here
// came from a tool; nothing on this screen is computed from a rule document.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { Button, Card, Inset, Row, Screen } from '../src/ui/kit';
import { useBooking, total } from '../src/booking';
import { niceDate, rupees, trainLabel } from '../src/format';
import { Colors, Typography } from '../src/theme/tokens';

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
      <Card>
        <Text style={styles.name}>{trainLabel(train)}</Text>
        <Inset>
          <Row label="कहाँ से" value={`${draft.fromName || train.from_code} · ${train.dep}`} />
          <Row label="कहाँ तक" value={`${draft.toName || train.to_code} · ${train.arr}`} />
          <Row label="तारीख़" value={niceDate(draft.date)} />
          <Row label="क्लास" value={travelClass.local || travelClass.label} />
        </Inset>
      </Card>

      <Card>
        <Text style={styles.section}>यात्री</Text>
        {draft.passengers.map((p) => (
          <Row key={p.id} label={p.local || p.name} value={`${p.age} वर्ष`} />
        ))}
      </Card>

      <Card>
        <Inset>
          <Row
            label={`किराया · ${draft.passengers.length} यात्री`}
            value={rupees(travelClass.fare * draft.passengers.length)}
          />
        </Inset>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>कुल</Text>
          <Text style={styles.total}>{rupees(total(draft))}</Text>
        </View>
      </Card>

      <View style={styles.safe}>
        <ShieldCheck size={18} color={Colors.greenText} />
        <Text style={styles.safeText}>
          पैसा तभी कटेगा जब आप नीचे पुष्टि करेंगी।
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontFamily: Typography.semiBold, fontSize: 18, color: Colors.ink },
  section: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.inkSecondary },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalLabel: { fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink },
  total: { fontFamily: Typography.bold, fontSize: 24, color: Colors.ink },
  safe: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6 },
  safeText: { flex: 1, fontFamily: Typography.regular, fontSize: 14, color: Colors.greenText, lineHeight: 21 },
  body: { fontFamily: Typography.regular, fontSize: 16, color: Colors.inkSecondary },
});
