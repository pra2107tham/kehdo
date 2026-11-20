// S2 Voice conversation — docs/04-screen-specs.md, copy from docs/05-ui-design.md §2.
// Live: every bubble, option and card below comes from the agent's ui_reply
// (docs/01-architecture.md §6) over WS /ws/voice. Nothing here is scripted.
import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, HelpCircle, Keyboard, RefreshCw, Send } from 'lucide-react-native';
import { Colors, Radii, Sizes, Typography } from '../src/theme/tokens';
import { VoiceOrb } from '../src/components/VoiceOrb';
import { SamjhaoSheet } from '../src/components/SamjhaoSheet';
import { useVoiceSession, UiReply } from '../src/voice/useVoiceSession';
import { awaitPayment } from '../src/voice/paymentBridge';

export default function VoiceScreen() {
  const router = useRouter();
  const session = useVoiceSession('hi');
  const [sheet, setSheet] = useState(false);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const [pickingDate, setPickingDate] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // Open the mic as soon as the socket is up — the user pressed the orb to get here.
  useEffect(() => {
    if (session.connected) void session.startMic();
  }, [session.connected]);

  const statusText = session.error
    ? 'दिक्कत आ गई'
    : !session.connected
      ? 'जुड़ रहा हूँ'
      : session.orb === 'thinking'
        ? 'सोच रहा हूँ'
        : session.orb === 'speaking'
          ? 'बोल रहा हूँ'
          : session.orb === 'listening'
            ? 'सुन रहा हूँ'
            : 'तैयार हूँ';

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    session.say(text);
    setDraft('');
    setTyping(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.iconBtn}>
          <ArrowLeft size={22} color={Colors.ink} />
        </Pressable>
        <View style={styles.status}>
          <View style={[styles.dot, session.orb === 'idle' && styles.dotIdle]} />
          <Text style={styles.statusText}>{statusText}</Text>
        </View>
        <View style={styles.langPill}>
          <Text style={styles.langPillText}>हिन्दी</Text>
        </View>
      </View>

      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.scroll}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
      >
        {session.turns.map((turn, i) => {
          if (turn.kind === 'user') {
            return (
              <View key={i} style={styles.userRow}>
                <View style={styles.userBubble}>
                  <Text style={styles.userText}>{turn.text}</Text>
                </View>
              </View>
            );
          }
          // A reply keeps its place in the conversation. Once answered it stays
          // readable but stops being tappable, so an old question can never be
          // answered again three steps later.
          return (
            <View key={i} style={turn.answered ? styles.answered : undefined}>
              <Animated.View entering={FadeInUp.duration(320)} style={styles.aiRow}>
                <View style={styles.aiAvatar}>
                  <VoiceOrb state="idle" size={28} onPress={() => {}} />
                </View>
                <View style={styles.aiBubble}>
                  <Text style={styles.aiText}>{turn.reply.text}</Text>
                </View>
              </Animated.View>
              {turn.reply.type !== 'text' && !turn.answered && (
                <Choices
                  reply={turn.reply}
                  onPick={(v: string, label: string) => {
                    if (v.toLowerCase() === 'confirm') {
                      // Pushed, not replaced: expo-router keeps this screen
                      // mounted, so the socket and the conversation survive.
                      awaitPayment(() => session.confirm());
                      return router.push({
                        pathname: '/payment',
                        params: { review: turn.reply.text },
                      });
                    }
                    // A date question is one whose options carry real dates.
                    // Any other option in it ("कोई और तारीख़") means "let me
                    // pick one" — whatever value the agent gave it, so the
                    // calendar does not depend on it remembering a sentinel.
                    if (v === 'PICK_DATE' || (!ISO.test(v) && (turn.reply.options ?? []).some((o) => ISO.test(o.value)))) {
                      return setPickingDate(true);
                    }
                    session.choose(v, label);
                  }}
                />
              )}
            </View>
          );
        })}

        {!!session.partial && (
          <View style={styles.userRow}>
            <View style={[styles.userBubble, styles.userBubblePartial]}>
              <Text style={styles.userText}>{session.partial}</Text>
            </View>
          </View>
        )}

        {!!session.agentPartial && (
          <View style={styles.aiRow}>
            <View style={styles.aiAvatar}>
              <VoiceOrb state="idle" size={28} onPress={() => {}} />
            </View>
            <View style={[styles.aiBubble, styles.aiBubblePartial]}>
              <Text style={styles.aiText}>{session.agentPartial}</Text>
            </View>
          </View>
        )}

        {session.steps.length > 0 && (
          <Animated.View entering={FadeIn.duration(220)} style={styles.stepsRow}>
            {session.steps.slice(-3).map((s2, i) => (
              <View key={i} style={styles.stepChip}>
                <Text style={styles.stepText} numberOfLines={1}>
                  {s2}
                </Text>
              </View>
            ))}
          </Animated.View>
        )}

        {!!session.error && (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{session.error}</Text>
            <Pressable onPress={session.reconnect} style={styles.retryBtn}>
              <RefreshCw size={16} color="#FFFFFF" />
              <Text style={styles.retryText}>फिर से कोशिश कीजिए</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {typing ? (
        <View style={styles.typeBar}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={send}
            autoFocus
            placeholder="लिखिए…"
            placeholderTextColor={Colors.inkMuted}
            style={styles.typeInput}
          />
          <Pressable onPress={send} style={styles.sendBtn}>
            <Send size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      ) : (
        <View style={styles.dock}>
          <Pressable onPress={() => setTyping(true)} style={styles.dockBtn}>
            <Keyboard size={20} color={Colors.inkSecondary} />
            <Text style={styles.dockText}>टाइप करें</Text>
          </Pressable>
          <VoiceOrb
            state={session.orb}
            level={session.level}
            size={76}
            onPress={() => {
              // While the agent talks, the tap is the barge-in. Otherwise it is the mic switch.
              if (session.orb === 'speaking') session.interrupt();
              else if (session.micOn) void session.stopMic();
              else void session.startMic();
            }}
          />
          <Pressable onPress={() => setSheet(true)} style={styles.dockBtn}>
            <HelpCircle size={20} color={Colors.blue} />
            <Text style={[styles.dockText, { color: Colors.blue }]}>समझाइए</Text>
          </Pressable>
        </View>
      )}

      {pickingDate && (
        <DateSheet
          onCancel={() => setPickingDate(false)}
          onPick={(iso: string, label: string) => {
            setPickingDate(false);
            session.choose(iso, label);
          }}
        />
      )}

      <SamjhaoSheet visible={sheet} onClose={() => setSheet(false)} />
    </SafeAreaView>
  );
}

// A real month grid. IRCTC opens booking 60 days out, so that is the far edge;
// anything before today or past it is visible but not tappable.
const HI_MONTHS = ['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'];
const HI_DAYS_SHORT = ['रवि','सोम','मंगल','बुध','गुरु','शुक्र','शनि'];
const BOOKING_WINDOW_DAYS = 60;

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function DateSheet({
  onPick,
  onCancel,
}: {
  onPick: (value: string, label: string) => void;
  onCancel: () => void;
}) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const last = new Date(today);
  last.setDate(today.getDate() + BOOKING_WINDOW_DAYS);

  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  // getDate() on day 0 of the next month is the length of this one, so leap
  // years and 31-day months need no table.
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const blanks = month.getDay();
  const canGoBack = month > new Date(today.getFullYear(), today.getMonth(), 1);
  const canGoOn = month < new Date(last.getFullYear(), last.getMonth(), 1);
  const step = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));

  return (
    <Animated.View entering={FadeIn.duration(200)} style={styles.payBackdrop}>
      <Animated.View entering={FadeInUp.duration(280)} style={styles.paySheet}>
        <View style={styles.calHead}>
          <Pressable
            onPress={() => canGoBack && step(-1)}
            style={[styles.calArrow, !canGoBack && styles.calArrowOff]}
            hitSlop={8}
          >
            <ChevronLeft size={22} color={canGoBack ? Colors.ink : Colors.inkMuted} />
          </Pressable>
          <Text style={styles.calMonth}>
            {HI_MONTHS[month.getMonth()]} {month.getFullYear()}
          </Text>
          <Pressable
            onPress={() => canGoOn && step(1)}
            style={[styles.calArrow, !canGoOn && styles.calArrowOff]}
            hitSlop={8}
          >
            <ChevronRight size={22} color={canGoOn ? Colors.ink : Colors.inkMuted} />
          </Pressable>
        </View>

        <View style={styles.calGrid}>
          {HI_DAYS_SHORT.map((d) => (
            <View key={d} style={styles.calCell}>
              <Text style={styles.calWeekday}>{d}</Text>
            </View>
          ))}
          {Array.from({ length: blanks }, (_, i) => <View key={`b${i}`} style={styles.calCell} />)}
          {Array.from({ length }, (_, i) => {
            const d = new Date(month.getFullYear(), month.getMonth(), i + 1);
            const open = d >= today && d <= last;
            const isToday = d.getTime() === today.getTime();
            const near = ['आज', 'कल', 'परसों'][Math.round((d.getTime() - today.getTime()) / 86400000)];
            const label = `${d.getDate()} ${HI_MONTHS[d.getMonth()]}`;
            return (
              <Pressable
                key={i}
                disabled={!open}
                onPress={() => onPick(iso(d), near ? `${near}, ${label}` : label)}
                style={styles.calCell}
              >
                <View style={[styles.calDay, isToday && styles.calToday]}>
                  <Text style={[styles.calDayText, !open && styles.calDayOff]}>{d.getDate()}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <Pressable onPress={onCancel} style={styles.payCancel}>
          <Text style={styles.payCancelText}>रहने दीजिए</Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

// Long answer sets do not belong in a chat log: show a few, fade the next one
// so it is visibly cut off, and let the user open the rest.
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const MAX_SHOWN = 5;
const COLLAPSED = 2;

function Choices({
  reply,
  onPick,
}: {
  reply: UiReply;
  onPick: (value: string, label: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rows: Array<{ value: string; node: React.ReactNode }> = [
    ...(reply.options ?? []).map((o) => ({
      value: o.value,
      node: (
        <Pressable onPress={() => onPick(o.value, o.label)} style={styles.option}>
          <Text style={styles.optionText}>{o.label}</Text>
        </Pressable>
      ),
    })),
    ...(reply.items ?? []).map((item) => ({
      value: item.value,
      node: (
        <Pressable onPress={() => onPick(item.value, item.title)} style={styles.card}>
          <View style={styles.cardTop}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.title}
            </Text>
            {!!item.badge && <Text style={styles.cardBadge}>{item.badge}</Text>}
          </View>
          {!!item.subtitle && <Text style={styles.cardSub}>{item.subtitle}</Text>}
          {!!item.note && <Text style={styles.cardNote}>{item.note}</Text>}
        </Pressable>
      ),
    })),
  ];

  const many = rows.length > MAX_SHOWN;
  const visible = !many || open ? rows : rows.slice(0, COLLAPSED);
  const teaser = many && !open ? rows[COLLAPSED] : null;

  return (
    <>
      {visible.map((r, i) => (
        <Animated.View key={r.value} entering={FadeInDown.delay(i * 80).duration(320)}>
          {r.node}
        </Animated.View>
      ))}

      {teaser && (
        <>
          <View style={styles.teaser} pointerEvents="none">
            {teaser.node}
            <LinearGradient
              colors={['rgba(250,249,245,0)', Colors.bg]}
              style={StyleSheet.absoluteFill}
            />
          </View>
          <Pressable onPress={() => setOpen(true)} style={styles.moreBtn}>
            <Text style={styles.moreText}>सभी {rows.length} देखिए</Text>
            <ChevronDown size={18} color={Colors.blue} />
          </Pressable>
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  iconBtn: {
    width: Sizes.controlSm,
    height: Sizes.controlSm,
    borderRadius: Sizes.controlSm / 2,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  status: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.blue },
  dotIdle: { backgroundColor: Colors.inkMuted },
  statusText: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.ink },
  langPill: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blueTint,
    justifyContent: 'center',
  },
  langPillText: { fontFamily: Typography.semiBold, fontSize: 13, color: Colors.blue },
  scroll: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 130 },
  userRow: { alignItems: 'flex-end', marginBottom: 10 },
  userBubble: {
    maxWidth: '85%',
    backgroundColor: Colors.blue,
    borderRadius: Radii.card,
    borderBottomRightRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  userBubblePartial: { opacity: 0.6 },
  aiBubblePartial: { opacity: 0.6 },
  userText: { fontFamily: Typography.medium, fontSize: 16, color: '#FFFFFF', lineHeight: 24 },
  aiRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 10 },
  aiAvatar: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  aiBubble: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    borderBottomLeftRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  aiText: { fontFamily: Typography.medium, fontSize: 16, color: Colors.ink, lineHeight: 24 },
  stepsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  stepChip: {
    maxWidth: '100%',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
  },
  stepText: { fontFamily: Typography.medium, fontSize: 12, color: Colors.inkSecondary },
  option: {
    minHeight: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blueTint,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 10,
    marginBottom: 8,
  },
  optionText: { fontFamily: Typography.semiBold, fontSize: 16, color: Colors.blue },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    marginBottom: Sizes.cardGap,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { flex: 1, fontFamily: Typography.bold, fontSize: 15, color: Colors.ink },
  cardBadge: { fontFamily: Typography.bold, fontSize: 15, color: Colors.ink },
  cardSub: {
    fontFamily: Typography.regular,
    fontSize: 13,
    color: Colors.inkSecondary,
    marginTop: 4,
  },
  teaser: { maxHeight: 54, overflow: 'hidden' },
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    marginBottom: Sizes.cardGap,
  },
  moreText: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.blue },
  cardNote: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
    color: Colors.greenText,
    marginTop: 6,
  },
  answered: { opacity: 0.55 },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: Sizes.controlSm,
    borderRadius: Radii.pill,
    backgroundColor: Colors.red,
    marginTop: 10,
  },
  retryText: { fontFamily: Typography.semiBold, fontSize: 14, color: '#FFFFFF' },
  payBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  paySheet: {
    backgroundColor: Colors.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 34,
    gap: 12,
  },
  calHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, paddingBottom: 12 },
  calArrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: Radii.pill },
  calArrowOff: { opacity: 0.3 },
  calMonth: { fontFamily: Typography.semiBold, fontSize: 18, color: Colors.ink },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  calWeekday: { fontFamily: Typography.regular, fontSize: 12, color: Colors.inkMuted },
  calDay: { width: 42, height: 42, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
  calToday: { backgroundColor: Colors.blueTint },
  calDayText: { fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink },
  calDayOff: { color: Colors.inkMuted, opacity: 0.45 },
  payTitle: { fontFamily: Typography.bold, fontSize: 22, color: Colors.ink },
  payReview: {
    fontFamily: Typography.regular,
    fontSize: 15,
    lineHeight: 24,
    color: Colors.inkSecondary,
  },
  payRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.tile,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  payTotalLabel: { fontFamily: Typography.bold, fontSize: 16, color: Colors.ink },
  payTotalVal: { fontFamily: Typography.bold, fontSize: 22, color: Colors.ink },
  payBtn: {
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payBtnText: { fontFamily: Typography.bold, fontSize: 16, color: '#FFFFFF' },
  payCancel: { height: Sizes.controlSm, alignItems: 'center', justifyContent: 'center' },
  payCancelText: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.inkSecondary },
  payBusy: { alignItems: 'center', gap: 10, paddingVertical: 18 },
  payBusyText: { fontFamily: Typography.medium, fontSize: 15, color: Colors.inkSecondary },
  errorCard: {
    backgroundColor: Colors.redTint,
    borderRadius: Radii.tile,
    padding: 14,
    marginTop: 8,
  },
  errorText: { fontFamily: Typography.medium, fontSize: 14, color: Colors.red },
  dock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.bg,
  },
  dockBtn: { width: 76, alignItems: 'center', gap: 4 },
  dockText: { fontFamily: Typography.semiBold, fontSize: 12, color: Colors.inkSecondary },
  typeBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.bg,
  },
  typeInput: {
    flex: 1,
    height: Sizes.input,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    paddingHorizontal: 18,
    fontFamily: Typography.medium,
    fontSize: 16,
    color: Colors.ink,
  },
  sendBtn: {
    width: Sizes.control,
    height: Sizes.control,
    borderRadius: Sizes.control / 2,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
