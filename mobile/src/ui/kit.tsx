// The pieces every tap screen is built from. Three layers (canvas, surface,
// inset) and one status vocabulary, so a fare line on the ticket screen and a
// fare line on the train screen are the same object.
import React from 'react';
import {
  ActivityIndicator,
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
import { ArrowLeft } from 'lucide-react-native';
import { Colors, Radii, Sizes, Tone, Typography, type ToneName } from '../theme/tokens';
import { VoiceOrb } from '../components/VoiceOrb';

export function Header({ title, onBack }: { title: string; onBack?: () => void }) {
  const router = useRouter();
  return (
    <View style={s.header}>
      <Pressable
        onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/home')))}
        style={s.backBtn}
        hitSlop={8}
      >
        <ArrowLeft size={22} color={Colors.ink} />
      </Pressable>
      <Text style={s.headerTitle} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

/** A screen: header, scrolling body, and the orb — every screen can be spoken to. */
export function Screen({
  title,
  children,
  scroll = true,
  onBack,
  root = false,
}: {
  title?: string;
  children: React.ReactNode;
  scroll?: boolean;
  onBack?: () => void;
  /** A tab the user lands on. There is nothing behind it, so no back arrow. */
  root?: boolean;
}) {
  const router = useRouter();
  const Body = scroll ? ScrollView : View;
  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      {title ? (
        root ? (
          <Text style={s.rootTitle}>{title}</Text>
        ) : (
          <Header title={title} onBack={onBack} />
        )
      ) : null}
      <Body
        style={scroll ? undefined : s.flex}
        // The orb floats over the bottom of the page, so the last card has to
        // end above it rather than slide underneath.
        contentContainerStyle={scroll ? [s.body, root && s.bodyRoot] : undefined}
      >
        {children}
      </Body>
      <View style={[s.dock, root && s.dockRoot]}>
        <VoiceOrb state="idle" size={58} onPress={() => router.push('/voice')} />
      </View>
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
  onPress,
  delay = 0,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  delay?: number;
}) {
  const inner = <View style={[s.card, style]}>{children}</View>;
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

export const Pill = ({ text, tone = 'blue' }: { text: string; tone?: ToneName }) => (
  <View style={[s.pill, { backgroundColor: Tone[tone].bg }]}>
    <Text style={[s.pillText, { color: Tone[tone].text }]}>{text}</Text>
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
    tone === 'primary' ? Colors.blue : tone === 'danger' ? Colors.redTint : Colors.surface;
  const fg =
    tone === 'primary' ? '#FFFFFF' : tone === 'danger' ? Colors.redText : Colors.ink;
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
        <ActivityIndicator color={Colors.blue} />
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
  body: { paddingHorizontal: 16, paddingBottom: 96, gap: Sizes.cardGap },
  bodyRoot: { paddingBottom: 88 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  backBtn: {
    width: Sizes.controlSm,
    height: Sizes.controlSm,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
  },
  rootTitle: {
    fontFamily: Typography.bold,
    fontSize: 26,
    color: Colors.ink,
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
  },
  headerTitle: { flex: 1, fontFamily: Typography.semiBold, fontSize: 20, color: Colors.ink },
  dock: { position: 'absolute', bottom: 18, right: 16 },
  dockRoot: { bottom: 12 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Sizes.cardPadding,
    gap: 8,
  },
  inset: { backgroundColor: Colors.inset, borderRadius: Radii.inset, padding: 12, gap: 6 },
  pill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radii.pill, alignSelf: 'flex-start' },
  pillText: { fontFamily: Typography.semiBold, fontSize: 13 },
  section: {
    fontFamily: Typography.semiBold,
    fontSize: 15,
    color: Colors.inkSecondary,
    marginTop: 12,
    marginBottom: 2,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  rowLabel: { fontFamily: Typography.regular, fontSize: 15, color: Colors.inkSecondary },
  rowValue: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.ink, flexShrink: 1, textAlign: 'right' },
  button: {
    height: Sizes.control,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  buttonOutline: { borderWidth: 1, borderColor: Colors.border },
  buttonText: { fontFamily: Typography.semiBold, fontSize: 16 },
  centre: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, gap: 12 },
  muted: { fontFamily: Typography.regular, fontSize: 15, color: Colors.inkMuted },
  errorText: { fontFamily: Typography.medium, fontSize: 16, color: Colors.inkSecondary },
});
