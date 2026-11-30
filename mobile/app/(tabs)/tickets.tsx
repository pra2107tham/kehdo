// मेरे टिकट — every ticket this user owns, from the same store the agent
// books into. A ticket bought by voice shows up here without a refresh dance.
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, Ticket as TicketIcon } from 'lucide-react-native';
import { fetchTickets, type Ticket } from '../../src/api';
import { useAsync } from '../../src/ui/useAsync';
import { Async, Card, Pill, Screen } from '../../src/ui/kit';
import { DottedRouteRail } from '../../src/components/DottedRouteRail';
import { PerforatedDivider } from '../../src/components/PerforatedDivider';
import { Colors, Radii, Typography, type ToneName } from '../../src/theme/tokens';
import { niceDate, trainLabel } from '../../src/format';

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
      {/* Segmented Tab Bar */}
      <View style={styles.tabs}>
        {(['upcoming', 'past'] as const).map((id) => (
          <Pressable
            key={id}
            onPress={() => setTab(id)}
            style={[styles.tab, tab === id && styles.tabOn]}
          >
            <Text style={[styles.tabText, tab === id && styles.tabTextOn]}>
              {id === 'upcoming' ? 'आगामी यात्राएँ' : 'पुरानी यात्राएँ'}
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
              <TicketIcon size={30} color={Colors.primary} />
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
              <View style={styles.empty}>
                <Text style={styles.emptyBody}>
                  {tab === 'past' ? 'पुरानी कोई यात्रा नहीं।' : 'आगे कोई यात्रा नहीं।'}
                </Text>
              </View>
            );
          }
          return shown.map((t, i) => {
            const status = STATUS[t.status] ?? { label: t.status, tone: 'blue' as ToneName };
            return (
              <Card
                key={t.pnr}
                delay={i * 50}
                style={styles.cardPad}
                onPress={() => router.push({ pathname: '/ticket', params: { pnr: t.pnr } })}
              >
                {/* Top: Train Label & Status Pill */}
                <View style={styles.cardTop}>
                  <Text style={styles.train} numberOfLines={1}>
                    {trainLabel(t)}
                  </Text>
                  <Pill text={status.label} tone={status.tone} />
                </View>

                {/* Route Visualizer */}
                <View style={styles.railWrapper}>
                  <DottedRouteRail
                    fromName={t.from_local || t.from_code}
                    fromCode={t.from_code}
                    toName={t.to_local || t.to_code}
                    toCode={t.to_code}
                    duration={niceDate(t.date)}
                  />
                </View>

                {/* Perforated Divider */}
                <PerforatedDivider />

                {/* Bottom Details Row */}
                <View style={styles.bottomRow}>
                  <View style={styles.pnrBadge}>
                    <Text style={styles.pnrLabel}>PNR</Text>
                    <Text style={styles.pnrValue}>{t.pnr}</Text>
                  </View>
                  <Text style={styles.seatInfo}>
                    {t.travel_class}
                    {t.coach ? ` · ${t.coach}` : ''}
                    {t.berths?.length ? `/${t.berths[0]}` : ''}
                  </Text>
                  <View style={styles.more}>
                    <Text style={styles.moreText}>देखें</Text>
                    <ChevronRight size={16} color={Colors.primary} />
                  </View>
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
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  tab: {
    paddingHorizontal: 18,
    height: 42,
    justifyContent: 'center',
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabOn: {
    backgroundColor: Colors.primaryTint,
    borderColor: Colors.primaryTint,
  },
  tabText: {
    fontFamily: Typography.medium,
    fontSize: 15,
    color: Colors.inkSecondary,
  },
  tabTextOn: {
    fontFamily: Typography.semiBold,
    color: Colors.primary,
  },
  cardPad: {
    padding: 0,
    overflow: 'hidden',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
    gap: 8,
  },
  train: {
    flex: 1,
    fontFamily: Typography.semiBold,
    fontSize: 17,
    color: Colors.ink,
  },
  railWrapper: {
    backgroundColor: Colors.inset,
    borderRadius: Radii.inset,
    marginHorizontal: 16,
    marginVertical: 6,
    padding: 12,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pnrBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primaryTint,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  pnrLabel: {
    fontFamily: Typography.regular,
    fontSize: 11,
    color: Colors.primary,
  },
  pnrValue: {
    fontFamily: Typography.latinBold,
    fontSize: 13,
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  seatInfo: {
    fontFamily: Typography.latinMedium,
    fontSize: 13,
    color: Colors.inkSecondary,
  },
  more: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  moreText: {
    fontFamily: Typography.semiBold,
    fontSize: 14,
    color: Colors.primary,
  },
  empty: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: Typography.semiBold,
    fontSize: 19,
    color: Colors.ink,
  },
  emptyBody: {
    fontFamily: Typography.regular,
    fontSize: 15,
    color: Colors.inkSecondary,
    textAlign: 'center',
    lineHeight: 23,
  },
});
