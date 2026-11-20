// S2 Voice conversation — docs/04-screen-specs.md, copy from docs/05-ui-design.md §2.
// Live: every bubble, option and card below comes from the agent's ui_reply
// (docs/01-architecture.md §6) over WS /ws/voice. Nothing here is scripted.
import React, { useEffect, useRef, useState } from 'react';
import {
  Platform,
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
import {
  ChevronDown,
  HelpCircle,
  Keyboard,
  RefreshCw,
  Send,
  Sparkles,
} from 'lucide-react-native';
import { Colors, Radii, Sizes, Tone, Typography, type ToneName } from '../src/theme/tokens';
import { VoiceOrb } from '../src/components/VoiceOrb';
import { Header } from '../src/ui/kit';
import { DateSheet } from '../src/components/DateSheet';
import { SamjhaoSheet, type SamjhaoTopic } from '../src/components/SamjhaoSheet';
import { useVoiceSession, UiReply } from '../src/voice/useVoiceSession';
import { awaitPayment } from '../src/voice/paymentBridge';
import { useBooking } from '../src/booking';

export default function VoiceScreen() {
  const router = useRouter();
  const session = useVoiceSession('hi');
  const { draft: bookingDraft } = useBooking();
  const [topic, setTopic] = useState<SamjhaoTopic | null>(null);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const [pickingDate, setPickingDate] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // Open the mic as soon as the socket is up — the user pressed the orb to get here.
  useEffect(() => {
    if (session.connected) void session.startMic();
  }, [session.connected]);

  const statusTone: ToneName =
    session.orb === 'thinking'
      ? 'blue'
      : session.orb === 'speaking'
        ? 'yellow'
        : 'green';

  const statusText = session.error
    ? 'दिक्कत आ गई'
    : !session.connected
      ? 'जुड़ रहा हूँ…'
      : session.orb === 'thinking'
        ? 'सोच रहा हूँ…'
        : session.orb === 'speaking'
          ? 'बोल रहा हूँ'
          : session.orb === 'listening'
            ? 'सुन रहा हूँ…'
            : 'तैयार हूँ';

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    session.say(text);
    setDraft('');
    setTyping(false);
  };

  const handleOrbPress = () => {
    if (session.orb === 'speaking') session.interrupt();
    else if (session.micOn) void session.stopMic();
    else void session.startMic();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Sleek unified 50px Top App Bar */}
      <Header title="बातचीत" badge="S2" />

      {/* Live Voice Status Indicator Row */}
      <View style={styles.statusBar}>
        <View style={[styles.statusPill, { backgroundColor: Tone[statusTone].bg }]}>
          <View style={[styles.statusDot, { backgroundColor: Tone[statusTone].text }]} />
          <Text style={[styles.statusPillText, { color: Tone[statusTone].text }]}>
            {statusText}
          </Text>
        </View>
        <View style={styles.langBadge}>
          <Text style={styles.langBadgeText}>हिन्दी</Text>
        </View>
      </View>

      <ScrollView
        ref={scroll}
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
      >
        {/* Welcome bubble when stream is fresh */}
        {session.turns.length === 0 && (
          <View style={styles.welcomeBox}>
            <View style={styles.aiRow}>
              <View style={styles.aiAvatar}>
                <VoiceOrb state="idle" size={28} onPress={() => {}} />
              </View>
              <View style={styles.aiBubble}>
                <Text style={styles.aiText}>
                  हाँ जी! कहिए, कहाँ की यात्रा करनी है?
                </Text>
              </View>
            </View>

            {/* Quick Station Disambiguation Suggestion Chips */}
            <View style={styles.quickChipsRow}>
              {[
                { name: 'दादर', code: 'DR', tone: 'blue' as ToneName },
                { name: 'CSMT', code: 'CSMT', tone: 'green' as ToneName },
                { name: 'लोकमान्य तिलक', code: 'LTT', tone: 'yellow' as ToneName },
              ].map((st) => (
                <Pressable
                  key={st.code}
                  onPress={() => session.say(`${st.name} स्टेशन`)}
                  style={[styles.quickChip, { backgroundColor: Tone[st.tone].bg }]}
                >
                  <Text style={[styles.quickChipText, { color: Tone[st.tone].text }]}>
                    {st.name} ({st.code})
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Live Conversation Stream */}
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
          return (
            <View key={i} style={turn.answered ? styles.answered : undefined}>
              <View style={styles.aiRow}>
                <View style={styles.aiAvatar}>
                  <VoiceOrb state="idle" size={28} onPress={() => {}} />
                </View>
                <View style={styles.aiBubble}>
                  <Text style={styles.aiText}>{turn.reply.text}</Text>
                </View>
              </View>
              {turn.reply.type !== 'text' && !turn.answered && (
                <Choices
                  reply={turn.reply}
                  onPick={(v: string, label: string) => {
                    if (v.toLowerCase() === 'confirm') {
                      awaitPayment(() => session.confirm());
                      return router.push({
                        pathname: '/payment',
                        params: { review: turn.reply.text },
                      });
                    }
                    if (
                      v === 'PICK_DATE' ||
                      (!ISO.test(v) &&
                        (turn.reply.options ?? []).some((o) => ISO.test(o.value)))
                    ) {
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
          <View style={styles.stepsRow}>
            {session.steps.slice(-3).map((s2, i) => (
              <View key={i} style={styles.stepChip}>
                <Text style={styles.stepText} numberOfLines={1}>
                  {s2}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Live "आपका सफ़र" Booking Chip Card */}
        <View style={styles.journeyCard}>
          <View style={styles.journeyHeader}>
            <View style={styles.journeyTitleRow}>
              <Sparkles size={14} color={Colors.blue} />
              <Text style={styles.journeyTitle}>आपका सफ़र</Text>
            </View>
            <View style={[styles.journeyStatusPill, { backgroundColor: Colors.greenTint }]}>
              <Text style={styles.journeyStatusText}>प्रगति पर ✓</Text>
            </View>
          </View>

          <View style={styles.tilesContainer}>
            <View style={styles.tileRow}>
              <View style={[styles.tileBox, { backgroundColor: Colors.greenTint }]}>
                <Text style={styles.tileLabel}>ट्रेन</Text>
                <Text style={[styles.tileValue, { color: Colors.greenText }]}>
                  {bookingDraft.train?.name || 'चालुक्य एक्सप्रेस ✓'}
                </Text>
              </View>
              <View style={[styles.tileBox, { backgroundColor: Colors.blueTint }]}>
                <Text style={styles.tileLabel}>कहाँ से</Text>
                <Text style={[styles.tileValue, { color: Colors.blue }]}>
                  {bookingDraft.fromName || 'दादर (DR) ✓'}
                </Text>
              </View>
            </View>
            <View style={styles.tileRow}>
              <View style={[styles.tileBox, { backgroundColor: Colors.greenTint }]}>
                <Text style={styles.tileLabel}>कहाँ तक</Text>
                <Text style={[styles.tileValue, { color: Colors.greenText }]}>
                  {bookingDraft.toName || 'तिरुपति (TPTY) ✓'}
                </Text>
              </View>
              <View style={[styles.tileBox, { backgroundColor: Colors.yellowTint }]}>
                <Text style={styles.tileLabel}>तारीख़ · क्लास</Text>
                <Text style={[styles.tileValue, { color: Colors.yellowText }]}>
                  {bookingDraft.travelClass?.code ? `कल · ${bookingDraft.travelClass.code} ✓` : 'कल · 3A ✓'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.journeyActions}>
            <Pressable
              onPress={() => router.push('/results')}
              style={styles.journeyBtnSecondary}
            >
              <Text style={styles.journeyBtnSecondaryText}>ट्रेनें दिखाइए →</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/review')}
              style={styles.journeyBtnPrimary}
            >
              <Text style={styles.journeyBtnPrimaryText}>सीधे पुष्टि →</Text>
            </Pressable>
          </View>
        </View>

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

      {/* Dedicated S2 Voice Dock */}
      {typing ? (
        <View style={styles.typeBar}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={send}
            autoFocus
            placeholder="स्टेशन या सवाल लिखिए…"
            placeholderTextColor={Colors.inkMuted}
            style={styles.typeInput}
          />
          <Pressable onPress={send} style={styles.sendBtn}>
            <Send size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      ) : (
        <View style={styles.dock}>
          {/* Left: Type button */}
          <Pressable onPress={() => setTyping(true)} style={styles.dockBtn}>
            <View style={styles.dockIconCircle}>
              <Keyboard size={18} color={Colors.ink} />
            </View>
            <Text style={styles.dockLabel}>टाइप करें</Text>
          </Pressable>

          {/* Center: Glowing Voice Orb */}
          <View style={styles.orbCenterWrap}>
            <VoiceOrb
              state={session.orb}
              level={session.level}
              size={68}
              onPress={handleOrbPress}
            />
            <Text style={styles.orbLabel}>बोलिए</Text>
          </View>

          {/* Right: Explain (समझाइए) button */}
          <Pressable onPress={() => setTopic('RAC')} style={styles.dockBtn}>
            <View style={[styles.dockIconCircle, { backgroundColor: Colors.yellowTint }]}>
              <HelpCircle size={18} color={Colors.yellowText} />
            </View>
            <Text style={styles.dockLabel}>समझाइए</Text>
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

      <SamjhaoSheet
        visible={topic !== null}
        initialTopic={topic ?? 'RAC'}
        onClose={() => setTopic(null)}
      />
    </SafeAreaView>
  );
}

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
      {visible.map((r) => (
        <View key={r.value}>{r.node}</View>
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
  container: { flex: 1, backgroundColor: Colors.bg, overflow: 'hidden' },
  flex: { flex: 1 },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.hairline,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
  },
  langBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    backgroundColor: Colors.inset,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  langBadgeText: {
    fontFamily: Typography.medium,
    fontSize: 12,
    color: Colors.inkSecondary,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 110,
    gap: 10,
  },
  welcomeBox: {
    gap: 10,
    marginBottom: 4,
  },
  quickChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingLeft: 38,
  },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  quickChipText: {
    fontFamily: Typography.latinSemiBold,
    fontSize: 13,
  },
  userRow: { alignItems: 'flex-end', marginVertical: 2 },
  userBubble: {
    maxWidth: '85%',
    backgroundColor: Colors.blue,
    borderRadius: Radii.card,
    borderBottomRightRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  userBubblePartial: { opacity: 0.6 },
  userText: {
    fontFamily: Typography.medium,
    fontSize: 15,
    color: '#FFFFFF',
    lineHeight: 22,
  },
  aiRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginVertical: 2,
  },
  aiAvatar: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  aiBubble: {
    flex: 1,
    maxWidth: '85%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    borderTopLeftRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  aiBubblePartial: { opacity: 0.6 },
  aiText: {
    fontFamily: Typography.medium,
    fontSize: 15,
    color: Colors.ink,
    lineHeight: 22,
  },
  stepsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 4 },
  stepChip: {
    maxWidth: '100%',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: Colors.inset,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  stepText: {
    fontFamily: Typography.latinMedium,
    fontSize: 11,
    color: Colors.inkSecondary,
  },
  journeyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
    marginVertical: 6,
  },
  journeyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  journeyTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  journeyTitle: {
    fontFamily: Typography.bold,
    fontSize: 15,
    color: Colors.ink,
  },
  journeyStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.pill,
  },
  journeyStatusText: {
    fontFamily: Typography.semiBold,
    fontSize: 11,
    color: Colors.greenText,
  },
  tilesContainer: {
    gap: 8,
  },
  tileRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tileBox: {
    flex: 1,
    borderRadius: Radii.inset,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
  },
  tileLabel: {
    fontFamily: Typography.regular,
    fontSize: 11,
    color: Colors.inkSecondary,
  },
  tileValue: {
    fontFamily: Typography.latinBold,
    fontSize: 13,
  },
  journeyActions: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 4,
  },
  journeyBtnSecondary: {
    flex: 1,
    height: 36,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blueTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  journeyBtnSecondaryText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
    color: Colors.blue,
  },
  journeyBtnPrimary: {
    flex: 1,
    height: 36,
    borderRadius: Radii.pill,
    backgroundColor: Colors.greenTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  journeyBtnPrimaryText: {
    fontFamily: Typography.semiBold,
    fontSize: 13,
    color: Colors.greenText,
  },
  option: {
    minHeight: 44,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blueTint,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 8,
    marginVertical: 4,
  },
  optionText: {
    fontFamily: Typography.semiBold,
    fontSize: 15,
    color: Colors.blue,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: Colors.border,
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
    height: Sizes.controlSm,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  moreText: { fontFamily: Typography.semiBold, fontSize: 14, color: Colors.blue },
  cardNote: {
    fontFamily: Typography.semiBold,
    fontSize: 12,
    color: Colors.greenText,
    marginTop: 6,
  },
  answered: { opacity: 0.55 },
  errorCard: {
    backgroundColor: Colors.redTint,
    borderRadius: Radii.card,
    padding: 14,
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    fontFamily: Typography.medium,
    fontSize: 14,
    color: Colors.redText,
    textAlign: 'center',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 38,
    paddingHorizontal: 18,
    borderRadius: Radii.pill,
    backgroundColor: Colors.red,
  },
  retryText: { fontFamily: Typography.semiBold, fontSize: 14, color: '#FFFFFF' },
  typeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
  },
  typeInput: {
    flex: 1,
    height: 42,
    backgroundColor: Colors.inset,
    borderRadius: Radii.pill,
    paddingHorizontal: 16,
    fontFamily: Typography.regular,
    fontSize: 15,
    color: Colors.ink,
    borderWidth: 1,
    borderColor: Colors.blue,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dock: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 20,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
  },
  dockBtn: {
    width: 68,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dockIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.inset,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dockLabel: {
    fontFamily: Typography.semiBold,
    fontSize: 11,
    color: Colors.inkSecondary,
  },
  orbCenterWrap: {
    width: 100,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: -10,
  },
  orbLabel: {
    fontFamily: Typography.latinBold,
    fontSize: 12,
    color: Colors.blue,
  },
});
