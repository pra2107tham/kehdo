// मेरे टिकट — every ticket this user owns, from the same store the agent
// books into. A ticket bought by voice shows up here without a refresh dance.
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, Ticket as TicketIcon } from 'lucide-react-native';
import { fetchTickets, type Ticket } from '../../src/api';
import { useAsync } from '../../src/ui/useAsync';
import { Async, Card, Inset, Pill, Screen } from '../../src/ui/kit';
import { Colors, Typography, type ToneName } from '../../src/theme/tokens';
import { niceDate, routeLabel, trainLabel } from '../../src/format';

const STATUS: Record<string, { label: string; tone: ToneName }> = {
  CONFIRMED: { label: 'कन्फर्म', tone: 'green' },
  RAC: { label: 'RAC', tone: 'yellow' },
  WAITLIST: { label: 'प्रतीक्षा सूची', tone: 'red' },
  CANCELLED: { label: 'रद्द', tone: 'red' },
};

/** A journey already travelled is history, not something you can still cancel. */
const isPast = (t: Ticket) => t.date < new Date().toISOString().slice(0, 10);

export default function TicketsScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const tickets = useAsync(() => fetchTickets(), []);

  return (
    <Screen title="मेरे टिकट" root>
      <View style={styles.tabs}>
        {(['upcoming', 'past'] as const).map((id) => (
          <Pressable
            key={id}
            onPress={() => setTab(id)}
            style={[styles.tab, tab === id && styles.tabOn]}
          >
            <Text style={[styles.tabText, tab === id && styles.tabTextOn]}>
              {id === 'upcoming' ? 'आगामी' : 'पुरानी'}
            </Text>
          </Pressable>
        ))}
      </View>

      <Async
        state={tickets}
        retry={tickets.retry}
        empty={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <TicketIcon size={30} color={Colors.blue} />
            </View>
            <Text style={styles.emptyTitle}>अभी कोई टिकट नहीं है</Text>
            <Text style={styles.emptyBody}>
              नीचे का गोला दबाइए और बोलिए — “मुंबई से तिरुपति का टिकट”
            </Text>
          </View>
        }
      >
        {(all) => {
          const shown = all.filter((t) => (tab === 'past' ? isPast(t) : !isPast(t)));
          if (!shown.length) {
            return (
              <Text style={styles.emptyBody}>
                {tab === 'past' ? 'पुरानी कोई यात्रा नहीं।' : 'आगे कोई यात्रा नहीं।'}
              </Text>
            );
          }
          return shown.map((t, i) => {
            const status = STATUS[t.status] ?? { label: t.status, tone: 'blue' as ToneName };
            return (
              <Card
                key={t.pnr}
                delay={i * 50}
                onPress={() => router.push({ pathname: '/ticket', params: { pnr: t.pnr } })}
              >
                <View style={styles.cardTop}>
                  <Text style={styles.train} numberOfLines={1}>
                    {trainLabel(t)}
                  </Text>
                  <Pill text={status.label} tone={status.tone} />
                </View>
                <Text style={styles.route}>
                  {routeLabel(t)} · {niceDate(t.date)}
                </Text>
                <Inset>
                  <View style={styles.pnrRow}>
                    <Text style={styles.pnrLabel}>PNR</Text>
                    <Text style={styles.pnr}>{t.pnr}</Text>
                  </View>
                  <Text style={styles.coach}>
                    {t.travel_class}
                    {t.coach ? ` · कोच ${t.coach}` : ''}
                    {t.berths?.length ? ` · बर्थ ${t.berths.join(', ')}` : ''}
                  </Text>
                </Inset>
                <View style={styles.more}>
                  <Text style={styles.moreText}>पूरा टिकट देखिए</Text>
                  <ChevronRight size={17} color={Colors.blue} />
                </View>
              </Card>
            );
          });
        }}
      </Async>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  tab: {
    paddingHorizontal: 18,
    height: 42,
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabOn: { backgroundColor: Colors.blueTint, borderColor: Colors.blueTint },
  tabText: { fontFamily: Typography.medium, fontSize: 15, color: Colors.inkSecondary },
  tabTextOn: { fontFamily: Typography.semiBold, color: Colors.blue },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  train: { flex: 1, fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink },
  route: { fontFamily: Typography.regular, fontSize: 15, color: Colors.inkSecondary },
  pnrRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pnrLabel: { fontFamily: Typography.regular, fontSize: 13, color: Colors.inkMuted },
  // PNR and codes stay in Latin digits: that is how they are printed on the
  // ticket and read out at the counter.
  pnr: { fontFamily: Typography.bold, fontSize: 17, color: Colors.ink, letterSpacing: 1 },
  coach: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkSecondary },
  more: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  moreText: { fontFamily: Typography.semiBold, fontSize: 14, color: Colors.blue },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 40, paddingHorizontal: 24 },
  emptyIcon: {
    width: 64, height: 64, borderRadius: 999, backgroundColor: Colors.blueTint,
    alignItems: 'center', justifyContent: 'center',
  },
  emptyTitle: { fontFamily: Typography.semiBold, fontSize: 19, color: Colors.ink },
  emptyBody: {
    fontFamily: Typography.regular, fontSize: 15, color: Colors.inkSecondary,
    textAlign: 'center', lineHeight: 23,
  },
});
