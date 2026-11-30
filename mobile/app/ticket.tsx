import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { CheckCircle2, Navigation, Search, Share2, Volume2, XCircle } from 'lucide-react-native';
import { Colors, Radii, Sizes, Typography } from '../src/theme/tokens';
import { fetchTickets, type Ticket } from '../src/api';
import { Card, Pill, Screen } from '../src/ui/kit';
import { DottedRouteRail } from '../src/components/DottedRouteRail';
import { PerforatedDivider } from '../src/components/PerforatedDivider';
import { niceDate } from '../src/format';

export default function TicketScreen() {
  const router = useRouter();
  const { pnr } = useLocalSearchParams<{ pnr?: string }>();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');

  useEffect(() => {
    let live = true;
    fetchTickets()
      .then((ts) => {
        if (!live) return;
        const asked = pnr ? ts.find((t) => t.pnr === pnr) : undefined;
        const upcoming = ts.filter((t) => t.status !== 'CANCELLED');
        setTicket(asked ?? upcoming[0] ?? ts[0] ?? null);
        setState(ts.length ? 'ready' : 'empty');
      })
      .catch(() => live && setState('error'));
    return () => {
      live = false;
    };
  }, [pnr]);

  const readTicket = () => {
    if (!ticket) return;
    Speech.stop();
    Speech.speak(
      `आपका ${ticket.name} का टिकट ${ticket.status === 'CONFIRMED' ? 'कन्फर्म' : ticket.status} है। ` +
        `पी एन आर ${ticket.pnr.split('').join(' ')}। यात्रा की तारीख ${niceDate(ticket.date)}।`,
      { language: 'hi-IN', rate: 0.92 }
    );
  };

  useEffect(() => {
    if (state === 'ready') readTicket();
    return () => {
      Speech.stop();
    };
  }, [state, ticket?.pnr]);

  const shareTicket = () => {
    if (!ticket) return;
    Share.share({
      message:
        `कह दो टिकट (Demo)\nPNR: ${ticket.pnr}\n${ticket.name} (${ticket.train_no})\n` +
        `${ticket.from_code} → ${ticket.to_code} · ${niceDate(ticket.date)} · ${ticket.travel_class}`,
    });
  };

  if (state === 'loading') {
    return (
      <Screen title="टिकट">
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>टिकट लोड हो रहा है…</Text>
        </View>
      </Screen>
    );
  }

  if (state !== 'ready' || !ticket) {
    return (
      <Screen title="टिकट">
        <Card>
          <Text style={styles.errorTitle}>
            {state === 'error' ? 'टिकट नहीं मिल पाए' : 'अभी कोई टिकट नहीं'}
          </Text>
          <Text style={styles.errorBody}>
            {state === 'error'
              ? 'सर्वर से बात नहीं हो पाई। थोड़ी देर बाद देखिए।'
              : 'बोलकर टिकट बुक कीजिए — "मुंबई से तिरुपति का टिकट चाहिए"।'}
          </Text>
          <Pressable onPress={() => router.replace('/home')} style={styles.homeBtn}>
            <Text style={styles.homeBtnText}>होम पर जाएँ</Text>
          </Pressable>
        </Card>
      </Screen>
    );
  }

  const cancelled = ticket.status === 'CANCELLED';

  return (
    <Screen title="टिकट विवरण" badge="S8">
      {/* Success / Status Banner */}
      <View style={[styles.banner, cancelled && styles.bannerCancelled]}>
        <View style={styles.bannerIcon}>
          {cancelled ? (
            <XCircle size={28} color={Colors.red} />
          ) : (
            <CheckCircle2 size={28} color={Colors.green} />
          )}
        </View>
        <View style={styles.bannerTextCol}>
          <Text style={[styles.bannerTitle, cancelled && styles.bannerTitleCancelled]}>
            {cancelled ? 'टिकट रद्द हो गया' : 'टिकट पक्का हो गया!'}
          </Text>
          <Text style={styles.bannerSub}>
            {cancelled
              ? 'रिफंड 3-5 कार्यदिवसों में आपके खाते में आ जाएगा।'
              : 'शुभ यात्रा! PNR नंबर संभाल कर रखें।'}
          </Text>
        </View>
      </View>

      {/* Boarding Pass Style Card */}
      <Card style={styles.ticketCard}>
        {/* Card Header: PNR & Status */}
        <View style={styles.cardHeader}>
          <Pill text={`PNR ${ticket.pnr}`} tone="blue" mono />
          <Pill
            text={cancelled ? 'रद्द' : 'कन्फर्म'}
            tone={cancelled ? 'red' : 'green'}
          />
        </View>

        {/* Train Details */}
        <Text style={styles.trainName}>
          {ticket.name}
        </Text>
        <Text style={styles.trainNo}>ट्रेन नं. {ticket.train_no}</Text>

        {/* Route Rail */}
        <View style={styles.railContainer}>
          <DottedRouteRail
            fromName={ticket.from_local || ticket.from_code}
            fromCode={ticket.from_code}
            toName={ticket.to_local || ticket.to_code}
            toCode={ticket.to_code}
            duration={niceDate(ticket.date)}
          />
        </View>

        {/* Tear Line Perforation */}
        <PerforatedDivider />

        {/* Berth & Seat Info */}
        <View style={styles.seatGrid}>
          <View style={styles.seatCell}>
            <Text style={styles.seatLabel}>क्लास</Text>
            <Text style={styles.seatValue}>{ticket.travel_class}</Text>
          </View>
          <View style={styles.seatCell}>
            <Text style={styles.seatLabel}>कोच</Text>
            <Text style={styles.seatValue}>{ticket.coach ?? '—'}</Text>
          </View>
          <View style={styles.seatCell}>
            <Text style={styles.seatLabel}>बर्थ</Text>
            <Text style={styles.seatValue}>
              {ticket.berths?.length ? ticket.berths.join(', ') : '—'}
            </Text>
          </View>
          <View style={styles.seatCell}>
            <Text style={styles.seatLabel}>स्थिति</Text>
            <Text
              style={[
                styles.seatValue,
                { color: cancelled ? Colors.red : Colors.greenText },
              ]}
            >
              {cancelled ? 'रद्द' : 'पक्का'}
            </Text>
          </View>
        </View>
      </Card>

      {/* Aloud & Share Actions */}
      <View style={styles.actionsRow}>
        <Pressable onPress={readTicket} style={styles.actionBtn}>
          <Volume2 size={18} color={Colors.primary} />
          <Text style={styles.actionBtnText}>पढ़कर सुनाइए</Text>
        </Pressable>
        <Pressable onPress={shareTicket} style={[styles.actionBtn, styles.shareBtn]}>
          <Share2 size={18} color={Colors.greenText} />
          <Text style={[styles.actionBtnText, { color: Colors.greenText }]}>
            WhatsApp भेजें
          </Text>
        </Pressable>
      </View>

      {/* Quick Travel Utilities */}
      <View style={styles.shortcutsRow}>
        <Pressable
          onPress={() => router.push('/pnr')}
          style={styles.shortcutTile}
        >
          <View style={[styles.shortcutIcon, { backgroundColor: Colors.primaryTint }]}>
            <Search size={18} color={Colors.primary} />
          </View>
          <Text style={styles.shortcutText}>PNR स्थिति</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push('/live')}
          style={styles.shortcutTile}
        >
          <View style={[styles.shortcutIcon, { backgroundColor: Colors.yellowTint }]}>
            <Navigation size={18} color={Colors.yellowText} />
          </View>
          <Text style={styles.shortcutText}>ट्रेन कहाँ है?</Text>
        </Pressable>
      </View>

      {/* Cancellation Link */}
      {!cancelled && (
        <Pressable
          onPress={() =>
            router.push({ pathname: '/cancel', params: { pnr: ticket.pnr } })
          }
          style={styles.cancelLink}
        >
          <XCircle size={16} color={Colors.red} />
          <Text style={styles.cancelLinkText}>टिकट रद्द करें (Cancel)</Text>
        </Pressable>
      )}

      {/* Home CTA */}
      <Pressable onPress={() => router.replace('/home')} style={styles.homeBtn}>
        <Text style={styles.homeBtnText}>होम पर जाएँ</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  centerLoading: {
    paddingVertical: 60,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontFamily: Typography.medium,
    fontSize: 15,
    color: Colors.inkSecondary,
  },
  errorTitle: {
    fontFamily: Typography.bold,
    fontSize: 18,
    color: Colors.ink,
    marginBottom: 6,
  },
  errorBody: {
    fontFamily: Typography.regular,
    fontSize: 15,
    color: Colors.inkSecondary,
    lineHeight: 22,
    marginBottom: 16,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.greenTint,
    borderRadius: Radii.card,
    padding: 14,
    marginBottom: 6,
  },
  bannerCancelled: {
    backgroundColor: Colors.redTint,
  },
  bannerIcon: {
    width: 40,
    height: 40,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTextCol: {
    flex: 1,
    gap: 2,
  },
  bannerTitle: {
    fontFamily: Typography.bold,
    fontSize: 18,
    color: Colors.greenText,
  },
  bannerTitleCancelled: {
    color: Colors.redText,
  },
  bannerSub: {
    fontFamily: Typography.regular,
    fontSize: 13,
    color: Colors.inkSecondary,
  },
  ticketCard: {
    padding: 0,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 10,
  },
  trainName: {
    fontFamily: Typography.bold,
    fontSize: 20,
    color: Colors.ink,
    paddingHorizontal: 16,
  },
  trainNo: {
    fontFamily: Typography.latinMedium,
    fontSize: 13,
    color: Colors.inkMuted,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  railContainer: {
    backgroundColor: Colors.inset,
    borderRadius: Radii.inset,
    marginHorizontal: 16,
    padding: 14,
    marginBottom: 8,
  },
  seatGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  seatCell: {
    alignItems: 'center',
    gap: 4,
  },
  seatLabel: {
    fontFamily: Typography.regular,
    fontSize: 12,
    color: Colors.inkMuted,
  },
  seatValue: {
    fontFamily: Typography.latinBold,
    fontSize: 15,
    color: Colors.ink,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginVertical: 4,
  },
  actionBtn: {
    flex: 1,
    height: Sizes.controlSm,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareBtn: {
    backgroundColor: Colors.greenTint,
    borderColor: Colors.greenTint,
  },
  actionBtnText: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
    color: Colors.primary,
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: 10,
    marginVertical: 4,
  },
  shortcutTile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  shortcutIcon: {
    width: 34,
    height: 34,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutText: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
    color: Colors.ink,
  },
  cancelLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  cancelLinkText: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
    color: Colors.red,
  },
  homeBtn: {
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  homeBtnText: {
    fontFamily: Typography.bold,
    fontSize: 16,
    color: '#FFFFFF',
  },
});
