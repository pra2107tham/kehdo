// S1 Home — speak, or fill in three fields. Both roads lead to the same
// search, and the four things people come back for sit under it.
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  ArrowUpDown,
  ChevronRight,
  HelpCircle,
  Navigation,
  Search,
  Sparkles,
  TicketCheck,
  Users,
} from 'lucide-react-native';
import { Colors, Radii, Sizes, Typography } from '../../src/theme/tokens';
import { VoiceOrb } from '../../src/components/VoiceOrb';
import { DateSheet } from '../../src/components/DateSheet';
import { Card, Inset, Pill, Screen } from '../../src/ui/kit';
import { fetchTickets, findStations } from '../../src/api';
import { useAsync } from '../../src/ui/useAsync';
import { useBooking } from '../../src/booking';
import { niceDate, routeLabel, trainLabel } from '../../src/format';

const EXAMPLES = [
  '“मुंबई से तिरुपति, कल का टिकट”',
  '“चालुक्य एक्सप्रेस बुक कर दो”',
  '“मेरा टिकट कैंसिल कर दो”',
];

const UTILITIES = [
  { href: '/pnr' as const, label: 'PNR स्थिति', Icon: Search, tint: Colors.blueTint },
  { href: '/live' as const, label: 'ट्रेन कहाँ?', Icon: Navigation, tint: Colors.yellowTint },
  { href: '/saved-passengers' as const, label: 'यात्री', Icon: Users, tint: Colors.greenTint },
  { href: '/help' as const, label: 'समझाइए', Icon: HelpCircle, tint: Colors.redTint },
];

export default function HomeScreen() {
  const router = useRouter();
  const { set } = useBooking();
  const [phrase, setPhrase] = useState(0);
  const [from, setFrom] = useState('मुंबई');
  const [to, setTo] = useState('तिरुपति');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [pickingDate, setPickingDate] = useState(false);
  const [finding, setFinding] = useState(false);
  const [problem, setProblem] = useState('');
  const tickets = useAsync(() => fetchTickets(), []);
  const next = tickets.data?.find((t) => t.status !== 'CANCELLED');

  useEffect(() => {
    const id = setInterval(() => setPhrase((i) => (i + 1) % EXAMPLES.length), 9000);
    return () => clearInterval(id);
  }, []);

  // "मुंबई" is a city, not a station. Resolve both ends through the same
  // matcher the voice agent uses, so typing and speaking land on the same
  // place — and search the whole cluster, not one terminus of it.
  const search = async () => {
    setFinding(true);
    setProblem('');
    try {
      const [a, b] = await Promise.all([findStations(from), findStations(to)]);
      if (!a.length || !b.length) {
        setProblem(`${!a.length ? from : to} नाम का स्टेशन नहीं मिला।`);
        return;
      }
      const cluster = (c: typeof a) =>
        c.filter((x) => x.city === c[0].city).map((x) => x.code).join(',');
      const label = (c: typeof a) =>
        c.filter((x) => x.city === c[0].city).length > 1
          ? c[0].city_local || c[0].city
          : (c[0].local ?? c[0].name);

      set({
        fromCode: cluster(a),
        fromName: label(a),
        toCode: cluster(b),
        toName: label(b),
        date,
        train: null,
        travelClass: null,
      });
      router.push('/results');
    } catch {
      setProblem('अभी ढूँढ नहीं पाए। इंटरनेट देखिए।');
    } finally {
      setFinding(false);
    }
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  return (
    <Screen title="कह दो" root>
      <Animated.View entering={FadeInDown.duration(380)}>
        <Text style={styles.greeting}>नमस्ते</Text>
        <Text style={styles.headline}>कहाँ जाना है?</Text>
        <Text style={styles.sub}>माइक दबाइए और बोलिए।</Text>
      </Animated.View>

      <Card delay={60} style={styles.orbCard}>
        <VoiceOrb state="idle" size={92} onPress={() => router.push('/voice')} />
        <View style={styles.phrase}>
          <Sparkles size={14} color={Colors.yellowText} />
          <Text style={styles.phraseText}>{EXAMPLES[phrase]}</Text>
        </View>
      </Card>

      <Card delay={120}>
        <View style={styles.pairRow}>
          <View style={styles.pair}>
            <Text style={styles.fieldLabel}>कहाँ से</Text>
            <TextInput value={from} onChangeText={setFrom} style={styles.fieldInput} />
          </View>
          <Pressable onPress={swap} style={styles.swap} hitSlop={8}>
            <ArrowUpDown size={18} color={Colors.blue} />
          </Pressable>
          <View style={styles.pair}>
            <Text style={styles.fieldLabel}>कहाँ तक</Text>
            <TextInput value={to} onChangeText={setTo} style={styles.fieldInput} />
          </View>
        </View>
        <View style={styles.dateRow}>
          <Pressable onPress={() => setPickingDate(true)} style={styles.dateField}>
            <Text style={styles.fieldLabel}>तारीख़</Text>
            <Text style={styles.dateValue}>{niceDate(date, false)}</Text>
          </Pressable>
          <Pressable onPress={search} disabled={finding} style={styles.searchBtn}>
            <Search size={18} color="#FFFFFF" />
            <Text style={styles.searchText}>{finding ? 'ढूँढ रहे…' : 'ढूँढिए'}</Text>
          </Pressable>
        </View>
        {!!problem && <Text style={styles.problem}>{problem}</Text>}
      </Card>

      <Text style={styles.sectionTitle}>त्वरित सुविधाएँ</Text>
      <View style={styles.tiles}>
        {UTILITIES.map(({ href, label, Icon, tint }) => (
          <Pressable key={href} onPress={() => router.push(href)} style={styles.tile}>
            <View style={[styles.tileIcon, { backgroundColor: tint }]}>
              <Icon size={20} color={Colors.ink} />
            </View>
            <Text style={styles.tileLabel}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {next && (
        <>
          <Text style={styles.sectionTitle}>आगामी यात्रा</Text>
          <Card
            delay={60}
            onPress={() => router.push({ pathname: '/ticket', params: { pnr: next.pnr } })}
          >
            <View style={styles.tripTop}>
              <Text style={styles.tripTrain} numberOfLines={1}>
                {trainLabel(next)}
              </Text>
              <Pill text="कन्फर्म" tone="green" />
            </View>
            <Inset style={styles.tripRow}>
              <Text style={styles.tripRoute} numberOfLines={1}>
                {routeLabel(next)} · {niceDate(next.date, false)}
              </Text>
              <ChevronRight size={18} color={Colors.inkMuted} />
            </Inset>
          </Card>
        </>
      )}

      {pickingDate && (
        <DateSheet
          onCancel={() => setPickingDate(false)}
          onPick={(iso) => {
            setDate(iso);
            setPickingDate(false);
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  greeting: { fontFamily: Typography.regular, fontSize: 15, color: Colors.inkSecondary },
  headline: { fontFamily: Typography.bold, fontSize: 28, color: Colors.ink },
  sub: { fontFamily: Typography.regular, fontSize: 15, color: Colors.inkSecondary },
  orbCard: { alignItems: 'center', paddingVertical: 20, gap: 14 },
  phrase: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: Colors.yellowTint, borderRadius: Radii.pill,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  phraseText: { fontFamily: Typography.medium, fontSize: 14, color: Colors.yellowText },
  pairRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pair: { flex: 1, backgroundColor: Colors.inset, borderRadius: Radii.inset, padding: 10 },
  swap: {
    width: 38, height: 38, borderRadius: Radii.pill, backgroundColor: Colors.surface,
    borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center',
  },
  fieldLabel: { fontFamily: Typography.regular, fontSize: 12, color: Colors.inkMuted },
  fieldInput: {
    fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink, padding: 0, minHeight: 26,
  },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateField: { flex: 1, backgroundColor: Colors.inset, borderRadius: Radii.inset, padding: 10 },
  dateValue: { fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink },
  searchBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8, height: Sizes.control,
    paddingHorizontal: 20, borderRadius: Radii.pill, backgroundColor: Colors.blue,
  },
  searchText: { fontFamily: Typography.semiBold, fontSize: 16, color: '#FFFFFF' },
  problem: { fontFamily: Typography.medium, fontSize: 14, color: Colors.redText },
  sectionTitle: {
    fontFamily: Typography.semiBold, fontSize: 15, color: Colors.inkSecondary, marginTop: 8,
  },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: {
    flex: 1, alignItems: 'center', gap: 8, paddingVertical: 14,
    backgroundColor: Colors.surface, borderRadius: Radii.card,
    borderWidth: 1, borderColor: Colors.border,
  },
  tileIcon: { width: 42, height: 42, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontFamily: Typography.semiBold, fontSize: 13, color: Colors.ink, textAlign: 'center' },
  tripTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  tripTrain: { flex: 1, fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink },
  tripRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tripRoute: { flex: 1, fontFamily: Typography.regular, fontSize: 15, color: Colors.inkSecondary },
});
