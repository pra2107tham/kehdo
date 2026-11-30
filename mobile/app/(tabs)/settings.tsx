// सेटिंग्स — only controls that actually do something. A switch that does
// nothing is worse than no switch for someone who is unsure of the app.
import React from 'react';
import { Linking, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { ChevronRight, Info, Type, Users } from 'lucide-react-native';
import { Card, Inset, Screen, SectionTitle } from '../../src/ui/kit';
import { usePrefs, type Lang } from '../../src/prefs';
import { t } from '../../src/i18n';
import { Colors, Radii, Typography } from '../../src/theme/tokens';

const LANGS: { id: Lang; label: string }[] = [
  { id: 'hi', label: 'हिन्दी' },
  { id: 'mr', label: 'मराठी' },
];

const SPEEDS = [
  { rate: 0.8, key: 'slow' },
  { rate: 0.95, key: 'normal' },
  { rate: 1.15, key: 'fast' },
] as const;

export default function SettingsScreen() {
  const router = useRouter();
  const { lang, setLang, voiceReplies, setVoiceReplies, speechRate, setSpeechRate } = usePrefs();
  const c = t(lang);

  // Changing the speed without hearing it is guesswork, so say something.
  const preview = (rate: number) => {
    setSpeechRate(rate);
    if (voiceReplies) {
      Speech.stop();
      Speech.speak(lang === 'mr' ? 'मी अशा वेगाने बोलेन.' : 'मैं इस गति से बोलूँगी।', {
        language: lang === 'mr' ? 'mr-IN' : 'hi-IN',
        rate,
      });
    }
  };

  return (
    <Screen title={c.settings} root>
      <SectionTitle>{c.language}</SectionTitle>
      <Card>
        <View style={styles.pills}>
          {LANGS.map((l) => (
            <Pressable
              key={l.id}
              onPress={() => setLang(l.id)}
              style={[styles.pill, lang === l.id && styles.pillOn]}
            >
              <Text style={[styles.pillText, lang === l.id && styles.pillTextOn]}>{l.label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.note}>
          और भाषाएँ जल्द: ગુજરાતી · বাংলা · தமிழ் · తెలుగు · ಕನ್ನಡ
        </Text>
      </Card>

      <SectionTitle>{c.voiceSpeed}</SectionTitle>
      <Card>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>{c.voiceReplies}</Text>
          <Switch
            value={voiceReplies}
            onValueChange={(v) => {
              setVoiceReplies(v);
              if (!v) Speech.stop();
            }}
            trackColor={{ true: Colors.primary, false: Colors.border }}
          />
        </View>
        <View style={styles.pills}>
          {SPEEDS.map((s) => (
            <Pressable
              key={s.rate}
              onPress={() => preview(s.rate)}
              style={[styles.pill, speechRate === s.rate && styles.pillOn]}
            >
              <Text style={[styles.pillText, speechRate === s.rate && styles.pillTextOn]}>
                {c[s.key]}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <SectionTitle>{c.textSize}</SectionTitle>
      <Card
        onPress={() =>
          Platform.OS === 'android'
            ? Linking.sendIntent('android.settings.ACCESSIBILITY_SETTINGS')
            : Linking.openSettings()
        }
      >
        {/* The phone already has this, it applies to every app, and the user
            has probably set it once already. Sending them there beats a second
            setting that only this app obeys. */}
        <View style={styles.linkRow}>
          <Type size={20} color={Colors.primary} />
          <Text style={styles.linkText}>फ़ोन की सेटिंग में अक्षर बड़े कीजिए</Text>
          <ChevronRight size={18} color={Colors.inkMuted} />
        </View>
      </Card>

      <SectionTitle>{c.passengers}</SectionTitle>
      <Card onPress={() => router.push('/saved-passengers')}>
        <View style={styles.linkRow}>
          <Users size={20} color={Colors.primary} />
          <Text style={styles.linkText}>सहेजे गए यात्री</Text>
          <ChevronRight size={18} color={Colors.inkMuted} />
        </View>
      </Card>

      <Card onPress={() => router.push('/help')}>
        <View style={styles.linkRow}>
          <Info size={20} color={Colors.primary} />
          <Text style={styles.linkText}>{c.help}</Text>
          <ChevronRight size={18} color={Colors.inkMuted} />
        </View>
      </Card>

      <Inset style={styles.about}>
        <Text style={styles.aboutText}>कह दो · बोलकर ट्रेन टिकट</Text>
        <Text style={styles.aboutMuted}>
          टिकट IRCTC के नियमों के अनुसार बुक होते हैं। किराया और जगह ट्रेन से आते हैं।
        </Text>
      </Inset>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pills: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  pill: {
    paddingHorizontal: 18, height: 44, justifyContent: 'center', borderRadius: Radii.pill,
    backgroundColor: Colors.inset, borderWidth: 1, borderColor: Colors.border,
  },
  pillOn: { backgroundColor: Colors.primaryTint, borderColor: Colors.primary },
  pillText: { fontFamily: Typography.medium, fontSize: 16, color: Colors.inkSecondary },
  pillTextOn: { fontFamily: Typography.semiBold, color: Colors.primary },
  note: { fontFamily: Typography.regular, fontSize: 13, color: Colors.inkMuted, lineHeight: 20 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchLabel: { fontFamily: Typography.semiBold, fontSize: 16, color: Colors.ink },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  linkText: { flex: 1, fontFamily: Typography.semiBold, fontSize: 16, color: Colors.ink },
  about: { marginTop: 16 },
  aboutText: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.ink },
  aboutMuted: { fontFamily: Typography.regular, fontSize: 13, color: Colors.inkMuted, lineHeight: 20 },
});
