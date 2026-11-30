// S1 Home — speak, or fill in three fields. Both roads lead to the same
// search, and the four things people come back for sit under it.
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  ArrowUpDown,
  ChevronRight,
  HelpCircle,
  Navigation,
  Search,
  Sparkles,
  Users,
} from 'lucide-react-native';
import { Colors, Radii, Sizes, Typography } from '../../src/theme/tokens';
import { VoiceOrb } from '../../src/components/VoiceOrb';
import { DateSheet } from '../../src/components/DateSheet';
import { DottedRouteRail } from '../../src/components/DottedRouteRail';
import { Card, Pill, Screen } from '../../src/ui/kit';
import { fetchTickets, findStations } from '../../src/api';
import { useAsync } from '../../src/ui/useAsync';
import { useBooking } from '../../src/booking';
import { niceDate, trainLabel } from '../../src/format';

const EXAMPLES = [
  '“मुंबई से तिरुपति, कल का टिकट”',
  '“चालुक्य एक्सप्रेस बुक कर दो”',
  '“मेरा टिकट कैंसिल कर दो”',
];

const UTILITIES = [
  { href: '/pnr' as const, label: 'PNR स्थिति', Icon: Search, tint: Colors.primaryTint },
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

  const HeroWrap = Platform.OS === 'web' ? View : Animated.View;

  return (
    <Screen title="कह दो" root>
      {/* Hero Greeting & Gradient Banner */}
      <HeroWrap {...(Platform.OS !== 'web' ? { entering: FadeInDown.duration(380) } : {})}>
        <LinearGradient
          colors={['#E3EEE6', '#F6F3EC']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.greetingHeader}>
            <Text style={styles.greeting}>नमस्ते</Text>
            <Text style={styles.headline}>कहाँ जाना है?</Text>
            <Text style={styles.sub}>माइक दबाइए और अपनी भाषा में बोलिए।</Text>
          </View>

          <View style={styles.orbWrap}>
            <VoiceOrb state="idle" size={92} onPress={() => router.push('/voice')} />
            <View style={styles.phrase}>
              <Sparkles size={14} color={Colors.yellowText} />
              <Text style={styles.phraseText}>{EXAMPLES[phrase]}</Text>
            </View>
          </View>
        </LinearGradient>
      </HeroWrap>

      {/* Manual Search Inputs */}
      <Card delay={120}>
        <View style={styles.pairRow}>
          <View style={styles.pair}>
            <Text style={styles.fieldLabel}>कहाँ से</Text>
            <TextInput value={from} onChangeText={setFrom} style={styles.fieldInput} />
          </View>
          <Pressable onPress={swap} style={styles.swap} hitSlop={8}>
            <ArrowUpDown size={18} color={Colors.primary} />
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

      {/* Quick Utilities */}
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

      {/* Upcoming Journey Card */}
      {next && (
        <>
          <Text style={styles.sectionTitle}>आगामी यात्रा</Text>
          <Card
            delay={60}
            style={styles.upcomingCard}
            onPress={() => router.push({ pathname: '/ticket', params: { pnr: next.pnr } })}
          >
            <View style={styles.tripTop}>
              <Text style={styles.tripTrain} numberOfLines={1}>
                {trainLabel(next)}
              </Text>
              <Pill text="कन्फर्म" tone="green" />
            </View>
            <View style={styles.upcomingRail}>
              <DottedRouteRail
                fromName={next.from_local || next.from_code}
                fromCode={next.from_code}
                toName={next.to_local || next.to_code}
                toCode={next.to_code}
                duration={niceDate(next.date, false)}
              />
            </View>
            <View style={styles.tripBottom}>
              <Text style={styles.tripPnr}>PNR {next.pnr}</Text>
              <View style={styles.tripAction}>
                <Text style={styles.tripActionText}>टिकट देखें</Text>
                <ChevronRight size={16} color={Colors.primary} />
              </View>
            </View>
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
  heroCard: {
    borderRadius: Radii.card,
    padding: 16,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#CFE3D6',
  },
  greetingHeader: {
    gap: 2,
    marginBottom: 10,
  },
  greeting: {
    fontFamily: Typography.medium,
    fontSize: 14,
    color: Colors.primary,
  },
  headline: {
    fontFamily: Typography.bold,
    fontSize: 24,
    color: Colors.ink,
  },
  sub: {
    fontFamily: Typography.regular,
    fontSize: 14,
    color: Colors.inkSecondary,
  },
  orbWrap: {
    alignItems: 'center',
    paddingVertical: 6,
    gap: 12,
  },
  phrase: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.yellowTint,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  phraseText: {
    fontFamily: Typography.medium,
    fontSize: 13,
    color: Colors.yellowText,
  },
  pairRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pair: {
    flex: 1,
    backgroundColor: Colors.inset,
    borderRadius: Radii.inset,
    padding: 10,
  },
  swap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: {
    fontFamily: Typography.regular,
    fontSize: 12,
    color: Colors.inkMuted,
  },
  fieldInput: {
    fontFamily: Typography.semiBold,
    fontSize: 16,
    color: Colors.ink,
    padding: 0,
    minHeight: 26,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  dateField: {
    flex: 1,
    backgroundColor: Colors.inset,
    borderRadius: Radii.inset,
    padding: 10,
  },
  dateValue: {
    fontFamily: Typography.latinSemiBold,
    fontSize: 16,
    color: Colors.ink,
  },
  searchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 48,
    paddingHorizontal: 20,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blue,
  },
  searchText: {
    fontFamily: Typography.semiBold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  problem: {
    fontFamily: Typography.medium,
    fontSize: 14,
    color: Colors.redText,
    marginTop: 6,
  },
  sectionTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
    color: Colors.inkSecondary,
    marginTop: 8,
    marginBottom: 2,
    paddingHorizontal: 4,
  },
  tiles: {
    flexDirection: 'row',
    gap: 8,
  },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
    color: Colors.ink,
    textAlign: 'center',
  },
  upcomingCard: {
    padding: 0,
    overflow: 'hidden',
  },
  tripTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  tripTrain: {
    flex: 1,
    fontFamily: Typography.semiBold,
    fontSize: 16,
    color: Colors.ink,
  },
  upcomingRail: {
    backgroundColor: Colors.inset,
    borderRadius: Radii.inset,
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 12,
  },
  tripBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  tripPnr: {
    fontFamily: Typography.latinBold,
    fontSize: 13,
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  tripAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  tripActionText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
    color: Colors.primary,
  },
});
