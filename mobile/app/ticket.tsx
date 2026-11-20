import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { CheckCircle2, Share2, Volume2, XCircle } from 'lucide-react-native';
import { Colors, Radii, Sizes, Typography } from '../src/theme/tokens';
import { fetchTickets, Ticket } from '../src/api';

const HI_MONTHS = ['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'];

function niceDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : `${d.getDate()} ${HI_MONTHS[d.getMonth()]}`;
}

export default function TicketScreen() {
  const router = useRouter();
  // Arriving from the ticket list, show that ticket; arriving straight after
  // a booking, show the one they just bought.
  const { pnr } = useLocalSearchParams<{ pnr?: string }>();
  // The real ticket, from the same service the agent books through. A booking
  // made by voice has to be the booking this screen shows.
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
        `पी एन आर ${ticket.pnr.split('').join(' ')}।`,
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
      <SafeAreaView style={styles.container}>
        <View style={[styles.body, { alignItems: 'center' }]}>
          <ActivityIndicator size="large" color={Colors.blue} />
        </View>
      </SafeAreaView>
    );
  }

  if (state !== 'ready' || !ticket) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.body}>
          <Text style={styles.successTitle}>
            {state === 'error' ? 'टिकट नहीं मिल पाए' : 'अभी कोई टिकट नहीं'}
          </Text>
          <Text style={styles.route}>
            {state === 'error'
              ? 'सर्वर से बात नहीं हो पाई। थोड़ी देर बाद देखिए।'
              : 'बोलकर टिकट बुक कीजिए — "मुंबई से दिल्ली का टिकट चाहिए"।'}
          </Text>
          <Pressable onPress={() => router.replace('/home')} style={[styles.homeBtn, { marginTop: 20 }]}>
            <Text style={styles.homeBtnText}>होम पर जाएँ</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const cancelled = ticket.status === 'CANCELLED';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.body}>
        <View style={styles.successBanner}>
          {cancelled ? (
            <XCircle size={32} color={Colors.red} />
          ) : (
            <CheckCircle2 size={32} color={Colors.greenText} />
          )}
          <Text style={[styles.successTitle, cancelled && { color: Colors.red }]}>
            {cancelled ? 'टिकट रद्द हो गया' : 'टिकट पक्का हो गया!'}
          </Text>
        </View>

        <View style={styles.ticketCard}>
          <Text style={styles.pnr}>PNR: {ticket.pnr}</Text>
          <Text style={styles.train}>
            {ticket.train_no} · {ticket.name}
          </Text>
          <Text style={styles.route}>
            {ticket.from_code} → {ticket.to_code} · {niceDate(ticket.date)}
          </Text>
          <View style={[styles.seatBox, cancelled && { backgroundColor: Colors.redTint }]}>
            <Text style={[styles.seatText, cancelled && { color: Colors.red }]}>
              {ticket.travel_class} · {ticket.status}
            </Text>
          </View>
        </View>

        <View style={styles.rowBtns}>
          <Pressable onPress={readTicket} style={styles.tonalBtn}>
            <Volume2 size={18} color={Colors.blue} />
            <Text style={styles.tonalText}>पढ़कर सुनाइए</Text>
          </Pressable>
          <Pressable onPress={shareTicket} style={styles.tonalBtn}>
            <Share2 size={18} color={Colors.greenText} />
            <Text style={[styles.tonalText, { color: Colors.greenText }]}>WhatsApp भेजें</Text>
          </Pressable>
        </View>

        {!cancelled && (
          <Pressable onPress={() => router.push({ pathname: '/cancel', params: { pnr: ticket.pnr } })} style={styles.cancelLink}>
            <XCircle size={18} color={Colors.red} />
            <Text style={styles.cancelLinkText}>टिकट रद्द करें (Cancel)</Text>
          </Pressable>
        )}

        <Pressable onPress={() => router.replace('/home')} style={styles.homeBtn}>
          <Text style={styles.homeBtnText}>होम पर जाएँ</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  body: { flex: 1, padding: 20, justifyContent: 'center' },
  successBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  successTitle: { fontFamily: Typography.bold, fontSize: 24, color: Colors.greenText },
  ticketCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    marginBottom: 14,
  },
  pnr: { fontFamily: Typography.bold, fontSize: 14, color: Colors.blue, marginBottom: 6 },
  train: { fontFamily: Typography.bold, fontSize: 20, color: Colors.ink },
  route: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkSecondary, marginTop: 4 },
  seatBox: { backgroundColor: Colors.greenTint, borderRadius: Radii.tile, padding: 12, marginTop: 12 },
  seatText: { fontFamily: Typography.semiBold, fontSize: 14, color: Colors.greenText },
  rowBtns: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  tonalBtn: {
    flex: 1,
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tonalText: { fontFamily: Typography.semiBold, fontSize: 14, color: Colors.blue },
  cancelLink: {
    height: Sizes.controlSm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  cancelLinkText: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.red },
  homeBtn: {
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeBtnText: { fontFamily: Typography.bold, fontSize: 16, color: '#FFFFFF' },
});
