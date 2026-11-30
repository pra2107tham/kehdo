// The chrome every screen wears, so the app feels like one place.
//
// Top: back, title, the step badge for the booking flow, and the two controls
// that must never be more than one tap away — mute and "explain this".
// Bottom: exactly one of three. A tab bar with the orb docked in it (the
// screens you return to), a sticky action bar (the screens where you decide
// something), or the voice hint bar (everywhere else, so speaking is always
// offered rather than remembered).
import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Speech from 'expo-speech';
import { ArrowLeft, HelpCircle, Mic, Volume2, VolumeX } from 'lucide-react-native';
import { Colors, Radii, Sizes, Tone, Typography, type ToneName } from '../theme/tokens';
import { VoiceOrb } from '../components/VoiceOrb';
import { GoogleMark } from '../components/GoogleMark';
import { usePrefs } from '../prefs';

export function Header({
  title,
  badge,
  onBack,
  root = false,
}: {
  title: string;
  badge?: string;
  onBack?: () => void;
  root?: boolean;
}) {
  const router = useRouter();
  const { voiceReplies, setVoiceReplies } = usePrefs();
  return (
    <View style={s.header}>
      {/* Left side: back button or Google Brand Mark */}
      <View style={s.headerLeft}>
        {!root ? (
          <Pressable
            onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/home')))}
            style={s.iconBtn}
            hitSlop={8}
          >
            <ArrowLeft size={17} color={Colors.ink} />
          </Pressable>
        ) : (
          <View style={s.brandMarkWrap}>
            <GoogleMark size={14} />
          </View>
        )}
        <Text style={[s.headerTitle, root && s.rootTitle]} numberOfLines={1}>
          {title}
        </Text>
        {!!badge && (
          <View style={s.badge}>
            <Text style={s.badgeText}>{badge}</Text>
          </View>
        )}
      </View>

      {/* Right side: Mute toggle and Help button */}
      <View style={s.headerRight}>
        <Pressable
          onPress={() => {
            setVoiceReplies(!voiceReplies);
            if (voiceReplies) Speech.stop();
          }}
          style={[s.roundBtn, voiceReplies && s.roundBtnActive]}
          hitSlop={6}
        >
          {voiceReplies ? (
            <Volume2 size={15} color={Colors.primary} />
          ) : (
            <VolumeX size={15} color={Colors.inkMuted} />
          )}
        </Pressable>
        <Pressable
          onPress={() => router.push('/help')}
          style={s.roundBtn}
          hitSlop={6}
        >
          <HelpCircle size={15} color={Colors.inkSecondary} />
        </Pressable>
      </View>
    </View>
  );
}

/** The bottom of a screen with nothing to decide: speaking is always on offer. */
export function VoiceBar({ hint }: { hint?: string }) {
  const router = useRouter();
  return (
    <View style={s.voiceBar}>
      <Pressable onPress={() => router.push('/voice')} style={s.voiceHint}>
        <Mic size={16} color={Colors.inkMuted} />
        <Text style={s.voiceHintText} numberOfLines={1}>
          {hint ?? 'बोलकर कहें: “मुंबई से तिरुपति ट्रेन दिखाओ”'}
        </Text>
      </Pressable>
      <VoiceOrb state="idle" size={50} onPress={() => router.push('/voice')} />
    </View>
  );
}

export type Action = {
  label: string;
  onPress: () => void;
  /** Shown small, to the left — usually what it costs. */
  note?: string;
  secondary?: { label: string; onPress: () => void };
  tone?: 'primary' | 'danger' | 'go';
  busy?: boolean;
};

/** The bottom of a screen where something is decided. */
export function ActionBar({ action }: { action: Action }) {
  const bg =
    action.tone === 'go' ? Colors.green : action.tone === 'danger' ? Colors.red : Colors.primary;
  return (
    <View style={s.actionBar}>
      {action.secondary && (
        <Pressable onPress={action.secondary.onPress} style={s.actionSecondary}>
          <Text style={s.actionSecondaryText}>{action.secondary.label}</Text>
        </Pressable>
      )}
      {!!action.note && !action.secondary && (
        <View style={s.actionNote}>
          <Text style={s.actionNoteText}>{action.note}</Text>
        </View>
      )}
      <Pressable
        onPress={action.busy ? undefined : action.onPress}
        style={[s.actionBtn, { backgroundColor: bg }, action.busy && s.actionBusy]}
      >
        <Text style={s.actionBtnText}>{action.label}</Text>
      </Pressable>
    </View>
  );
}

export function Screen({
  title,
  badge,
  children,
  scroll = true,
  onBack,
  root = false,
  action,
  hint,
}: {
  title?: string;
  badge?: string;
  children: React.ReactNode;
  scroll?: boolean;
  onBack?: () => void;
  root?: boolean;
  action?: Action;
  hint?: string;
}) {
  const Body = scroll ? ScrollView : View;
  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      {title ? <Header title={title} badge={badge} onBack={onBack} root={root} /> : null}
      <Body
        style={s.flex}
        contentContainerStyle={scroll ? [s.body, root && s.bodyRoot] : undefined}
      >
        {children}
      </Body>
      {root ? null : action ? <ActionBar action={action} /> : <VoiceBar hint={hint} />}
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
  onPress,
  delay = 0,
  selected = false,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  delay?: number;
  selected?: boolean;
}) {
  const inner = <View style={[s.card, selected && s.cardOn, style]}>{children}</View>;
  if (Platform.OS === 'web') {
    return onPress ? <Pressable onPress={onPress}>{inner}</Pressable> : inner;
  }
  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(320)}>
      {onPress ? <Pressable onPress={onPress}>{inner}</Pressable> : inner}
    </Animated.View>
  );
}

/** Layer 2: the detail strip inside a card — a PNR, a fare, a route. */
export const Inset = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[s.inset, style]}>{children}</View>
);

export const Pill = ({ text, tone = 'blue', mono }: { text: string; tone?: ToneName; mono?: boolean }) => (
  <View style={[s.pill, { backgroundColor: Tone[tone].bg }]}>
    <Text style={[s.pillText, { color: Tone[tone].text }, mono && { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'ui-monospace, Menlo, monospace' }), letterSpacing: 0.5 }]}>{text}</Text>
  </View>
);

export const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <Text style={s.section}>{children}</Text>
);

export const Row = ({ label, value }: { label: string; value: string }) => (
  <View style={s.row}>
    <Text style={s.rowLabel}>{label}</Text>
    <Text style={s.rowValue}>{value}</Text>
  </View>
);

export function Button({
  label,
  onPress,
  tone = 'primary',
}: {
  label: string;
  onPress: () => void;
  tone?: 'primary' | 'quiet' | 'danger';
}) {
  const bg =
    tone === 'primary' ? Colors.primary : tone === 'danger' ? Colors.redTint : Colors.surface;
  const fg = tone === 'primary' ? '#FFFFFF' : tone === 'danger' ? Colors.redText : Colors.ink;
  return (
    <Pressable
      onPress={onPress}
      style={[s.button, { backgroundColor: bg }, tone !== 'primary' && s.buttonOutline]}
    >
      <Text style={[s.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** Loading, failed and nothing-here all look like something, never a blank screen. */
export function Async<T>({
  state,
  retry,
  empty,
  children,
}: {
  state: { data: T | null; error: string | null; loading: boolean };
  retry?: () => void;
  empty?: React.ReactNode;
  children: (data: T) => React.ReactNode;
}) {
  if (state.loading) {
    return (
      <View style={s.centre}>
        <ActivityIndicator color={Colors.primary} />
        <Text style={s.muted}>लाया जा रहा है…</Text>
      </View>
    );
  }
  if (state.error) {
    return (
      <View style={s.centre}>
        <Text style={s.errorText}>अभी जानकारी नहीं मिल पाई।</Text>
        {retry ? <Button label="फिर कोशिश कीजिए" onPress={retry} tone="quiet" /> : null}
      </View>
    );
  }
  if (!state.data || (Array.isArray(state.data) && state.data.length === 0)) {
    return <>{empty ?? <Text style={s.muted}>कुछ नहीं मिला।</Text>}</>;
  }
  return <>{children(state.data)}</>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },
  flex: { flex: 1 },
  body: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 24, gap: Sizes.cardGap },
  bodyRoot: { paddingBottom: 52 },
  header: {
    width: '100%',
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.hairline,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  brandMarkWrap: {
    paddingRight: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.inset,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 16,
    color: Colors.ink,
    flexShrink: 1,
  },
  rootTitle: {
    fontFamily: Typography.bold,
    fontSize: 17,
    color: Colors.primary,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primaryTint,
  },
  badgeText: {
    fontFamily: Typography.latinBold,
    fontSize: 11,
    color: Colors.primary,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  roundBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.inset,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundBtnActive: {
    backgroundColor: Colors.primaryTint,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardOn: {
    borderColor: Colors.primary,
    backgroundColor: Colors.inset,
  },
  inset: {
    backgroundColor: Colors.inset,
    borderRadius: Radii.inset,
    padding: 12,
    gap: 6,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    alignSelf: 'flex-start',
  },
  pillText: {
    fontFamily: Typography.latinSemiBold,
    fontSize: 12,
  },
  section: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
    color: Colors.inkSecondary,
    marginTop: 6,
    paddingHorizontal: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  rowLabel: {
    fontFamily: Typography.regular,
    fontSize: 14,
    color: Colors.inkSecondary,
  },
  rowValue: {
    fontFamily: Typography.latinSemiBold,
    fontSize: 14,
    color: Colors.ink,
  },
  button: {
    height: Sizes.control,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  buttonOutline: {
    borderWidth: 1,
    borderColor: Colors.border,
  },
  buttonText: {
    fontFamily: Typography.semiBold,
    fontSize: 16,
  },
  centre: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  muted: {
    fontFamily: Typography.regular,
    fontSize: 14,
    color: Colors.inkMuted,
  },
  errorText: {
    fontFamily: Typography.medium,
    fontSize: 14,
    color: Colors.redText,
  },
  voiceBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
  },
  voiceHint: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: Sizes.input,
    paddingHorizontal: 14,
    borderRadius: Radii.pill,
    backgroundColor: Colors.inset,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  voiceHintText: {
    flex: 1,
    fontFamily: Typography.regular,
    fontSize: 13,
    color: Colors.inkMuted,
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
  },
  actionNote: { flexShrink: 1 },
  actionNoteText: { fontFamily: Typography.latinBold, fontSize: 18, color: Colors.ink },
  actionSecondary: {
    height: Sizes.control,
    paddingHorizontal: 20,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionSecondaryText: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.ink },
  actionBtn: {
    flex: 1,
    height: Sizes.control,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBusy: { opacity: 0.6 },
  actionBtnText: { fontFamily: Typography.semiBold, fontSize: 16, color: '#FFFFFF' },
});
