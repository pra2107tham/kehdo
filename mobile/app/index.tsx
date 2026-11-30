// S0 Language pick — docs/04-screen-specs.md, copy from docs/05-ui-design.md §2.
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Check } from 'lucide-react-native';
import { Colors, Radii, Sizes, Typography } from '../src/theme/tokens';
import { VoiceOrb } from '../src/components/VoiceOrb';

const LIVE = [
  { code: 'hi', native: 'हिन्दी', latin: 'Hindi' },
  { code: 'mr', native: 'मराठी', latin: 'Marathi' },
] as const;

// Only Hindi + Marathi are live in the MVP. These stay honest: picking one disables Continue.
const SOON = [
  'ગુજરાતી', 'বাংলা', 'தமிழ்', 'తెలుగు', 'ಕನ್ನಡ', 'മലയാളം',
  'ਪੰਜਾਬੀ', 'ଓଡ଼ିଆ', 'অসমীয়া', 'اردو', 'भोजपुरी', 'कोंकणी',
];

export default function LanguagePickScreen() {
  const router = useRouter();
  const [lang, setLang] = useState<string>('hi'); // Hindi preselected
  const [soon, setSoon] = useState<string | null>(null);

  const canContinue = soon === null;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.Text entering={FadeInDown.duration(380)} style={styles.wordmark}>
          कह दो
        </Animated.Text>

        <Animated.View entering={FadeInDown.delay(60).duration(380)}>
          <Text style={styles.headline}>आपकी भाषा कौन-सी है?</Text>
          <Text style={styles.subline}>तुमची भाषा कोणती? · Choose your language</Text>
        </Animated.View>

        {LIVE.map((l, i) => {
          const active = lang === l.code && !soon;
          return (
            <Animated.View key={l.code} entering={FadeInDown.delay(120 + i * 60).duration(380)}>
              <Pressable
                onPress={() => {
                  setSoon(null);
                  setLang(l.code);
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                style={[styles.langCard, active && styles.langCardActive]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.langNative}>{l.native}</Text>
                  <Text style={styles.langLatin}>{l.latin}</Text>
                </View>
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active && <Check size={18} color="#FFFFFF" strokeWidth={3} />}
                </View>
              </Pressable>
            </Animated.View>
          );
        })}

        <Animated.Text entering={FadeInDown.delay(260).duration(380)} style={styles.moreLabel}>
          और भाषाएँ · More languages
        </Animated.Text>

        <View style={styles.chips}>
          {SOON.map((name, i) => (
            <Animated.View key={name} entering={FadeIn.delay(300 + i * 40).duration(260)}>
              <Pressable onPress={() => setSoon(name)} style={[styles.chip, soon === name && styles.chipActive]}>
                {/* No fontFamily: Noto Sans Devanagari has no glyphs for these scripts,
                    so let the platform pick a font that does. */}
                <Text style={[styles.chipText, soon === name && styles.chipTextActive]}>{name}</Text>
              </Pressable>
            </Animated.View>
          ))}
        </View>

        {soon && (
          <Animated.View entering={FadeIn.duration(220)} style={styles.soonNote}>
            <Text style={styles.soonText}>
              {soon} जल्द आ रही है। अभी हिन्दी या मराठी चुनिए।
            </Text>
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(420).duration(380)} style={styles.voiceRow}>
          <VoiceOrb state="idle" size={44} onPress={() => {}} />
          <Text style={styles.voiceText}>या बोलकर बताइए: “हिन्दी” या “मराठी”</Text>
        </Animated.View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={() => router.push('/home')}
          disabled={!canContinue}
          accessibilityState={{ disabled: !canContinue }}
          style={[styles.cta, !canContinue && styles.ctaDisabled]}
        >
          <Text style={[styles.ctaText, !canContinue && styles.ctaTextDisabled]}>
            {canContinue ? 'आगे बढ़िए →' : 'अभी हिन्दी या मराठी चुनिए'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: 20, paddingBottom: 92 },
  wordmark: { fontFamily: Typography.bold, fontSize: 26, color: Colors.primary, marginBottom: 10 },
  headline: { fontFamily: Typography.bold, fontSize: 24, color: Colors.ink },
  subline: {
    fontFamily: Typography.regular,
    fontSize: 14,
    color: Colors.inkSecondary,
    marginTop: 4,
    marginBottom: 14,
  },
  langCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    marginBottom: Sizes.cardGap,
  },
  langCardActive: { backgroundColor: Colors.primaryTint },
  langNative: { fontFamily: Typography.bold, fontSize: 20, color: Colors.ink },
  langLatin: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkSecondary, marginTop: 2 },
  radio: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { backgroundColor: Colors.primary },
  moreLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
    color: Colors.inkSecondary,
    marginTop: 10,
    marginBottom: 10,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    paddingHorizontal: 15,
    height: Sizes.controlSm,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: Colors.yellowTint },
  chipText: { fontSize: 15, color: Colors.inkSecondary },
  chipTextActive: { color: Colors.yellowText },
  soonNote: {
    backgroundColor: Colors.yellowTint,
    borderRadius: Radii.tile,
    padding: 14,
    marginTop: 14,
  },
  soonText: { fontFamily: Typography.medium, fontSize: 14, color: Colors.yellowText, lineHeight: 22 },
  voiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    marginTop: 12,
  },
  voiceText: { flex: 1, fontFamily: Typography.medium, fontSize: 14, color: Colors.inkSecondary },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: Colors.bg,
  },
  cta: {
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaDisabled: { backgroundColor: Colors.surfaceMuted },
  ctaText: { fontFamily: Typography.bold, fontSize: 17, color: '#FFFFFF' },
  ctaTextDisabled: { color: Colors.inkMuted },
});
