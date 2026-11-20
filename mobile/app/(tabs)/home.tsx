// S1 Home — docs/04-screen-specs.md, copy from docs/05-ui-design.md §2.
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { ChevronRight, HelpCircle, Radio, Search, Ticket, TicketCheck } from 'lucide-react-native';
import { Colors, Radii, Sizes, Typography } from '../../src/theme/tokens';
import { VoiceOrb } from '../../src/components/VoiceOrb';

const EXAMPLES = [
  '“मुंबई से तिरुपति, कल का टिकट”',
  '“चालुक्य एक्सप्रेस बुक कर दो”',
  '“मेरा टिकट कैंसिल कर दो”',
];

// The four things people come back for that are not a new booking.
const UTILITIES = [
  { href: '/tickets' as const, label: 'मेरे टिकट', Icon: Ticket },
  { href: '/pnr' as const, label: 'PNR स्थिति', Icon: TicketCheck },
  { href: '/live' as const, label: 'ट्रेन कहाँ है?', Icon: Radio },
  { href: '/help' as const, label: 'समझाइए', Icon: HelpCircle },
];

export default function HomeScreen() {
  const router = useRouter();
  const [phrase, setPhrase] = useState(0);
  const [from, setFrom] = useState('मुंबई');
  const [to, setTo] = useState('तिरुपति');
  const [date, setDate] = useState('21 नवंबर');

  // Rotating example phrases, 9s cycle (docs/05-ui-design.md §3 motion spec).
  useEffect(() => {
    const id = setInterval(() => setPhrase((i) => (i + 1) % EXAMPLES.length), 9000);
    return () => clearInterval(id);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View entering={FadeInDown.duration(380)} style={styles.topBar}>
          <Text style={styles.wordmark}>कह दो</Text>
          <Pressable onPress={() => router.push('/')} style={styles.langPill}>
            <Text style={styles.langPillText}>हिन्दी</Text>
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(60).duration(380)}>
          <Text style={styles.greeting}>नमस्ते</Text>
          <Text style={styles.headline}>कहाँ जाना है?</Text>
          <Text style={styles.subline}>माइक दबाइए और बोलिए।</Text>
        </Animated.View>

        <Animated.View entering={FadeIn.delay(160).duration(420)} style={styles.orbWrap}>
          <VoiceOrb state="idle" size={88} onPress={() => router.push('/voice')} />
          <Animated.View key={phrase} entering={FadeIn.duration(520)} style={styles.examplePill}>
            <Text style={styles.exampleText}>{EXAMPLES[phrase]}</Text>
          </Animated.View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(240).duration(380)} style={styles.formCard}>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>कहाँ से</Text>
            <TextInput value={from} onChangeText={setFrom} style={styles.fieldInput} />
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>कहाँ तक</Text>
            <TextInput value={to} onChangeText={setTo} style={styles.fieldInput} />
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>तारीख़</Text>
            <TextInput value={date} onChangeText={setDate} style={styles.fieldInput} />
          </View>
          <Pressable onPress={() => router.push('/results')} style={styles.searchBtn}>
            <Search size={18} color="#FFFFFF" />
            <Text style={styles.searchText}>ढूँढिए</Text>
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(380)}>
          <Text style={styles.utilTitle}>त्वरित सुविधाएँ</Text>
          <View style={styles.utils}>
            {UTILITIES.map(({ href, label, Icon }) => (
              <Pressable key={href} onPress={() => router.push(href)} style={styles.util}>
                <View style={styles.utilIcon}>
                  <Icon size={20} color={Colors.blue} />
                </View>
                <Text style={styles.utilLabel}>{label}</Text>
                <ChevronRight size={18} color={Colors.inkMuted} />
              </Pressable>
            ))}
          </View>
        </Animated.View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  utilTitle: {
    fontFamily: Typography.semiBold, fontSize: 15, color: Colors.inkSecondary,
    marginTop: 18, marginBottom: 8,
  },
  utils: { gap: 8 },
  util: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.surface, borderRadius: Radii.card,
    borderWidth: 1, borderColor: Colors.border, padding: 12,
  },
  utilIcon: {
    width: 40, height: 40, borderRadius: 999, backgroundColor: Colors.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },
  utilLabel: { flex: 1, fontFamily: Typography.semiBold, fontSize: 16, color: Colors.ink },
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: 20, paddingBottom: 8 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wordmark: { fontFamily: Typography.bold, fontSize: 22, color: Colors.blue },
  langPill: {
    height: 40,
    paddingHorizontal: 18,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blueTint,
    justifyContent: 'center',
  },
  langPillText: { fontFamily: Typography.semiBold, fontSize: 14, color: Colors.blue },
  greeting: { fontFamily: Typography.medium, fontSize: 16, color: Colors.inkSecondary, marginTop: 10 },
  headline: { fontFamily: Typography.bold, fontSize: 26, color: Colors.ink, marginTop: 2 },
  subline: { fontFamily: Typography.regular, fontSize: 15, color: Colors.inkSecondary, marginTop: 2 },
  orbWrap: { alignItems: 'center', marginTop: 6, marginBottom: 10 },
  examplePill: {
    marginTop: 2,
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
  },
  exampleText: { fontFamily: Typography.medium, fontSize: 14, color: Colors.inkSecondary },
  formCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    gap: 8,
  },
  field: { gap: 3 },
  fieldLabel: { fontFamily: Typography.semiBold, fontSize: 13, color: Colors.inkSecondary },
  fieldInput: {
    height: Sizes.input,
    borderRadius: Radii.tile,
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 16,
    fontFamily: Typography.medium,
    fontSize: 16,
    color: Colors.ink,
  },
  searchBtn: {
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },
  searchText: { fontFamily: Typography.bold, fontSize: 16, color: '#FFFFFF' },
  ticketsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: Sizes.control,
    borderRadius: Radii.card,
    backgroundColor: Colors.surface,
    paddingHorizontal: 20,
    marginTop: Sizes.cardGap,
  },
  ticketsText: { flex: 1, fontFamily: Typography.semiBold, fontSize: 16, color: Colors.ink },
});
