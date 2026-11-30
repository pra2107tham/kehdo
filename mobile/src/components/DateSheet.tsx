// One calendar for the whole app: the booking form and the voice flow ask the
// same question, so they should not ask it two different ways.
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Colors, Radii, Sizes, Typography } from '../theme/tokens';

// A real month grid. IRCTC opens booking 60 days out, so that is the far edge;
// anything before today or past it is visible but not tappable.
const HI_MONTHS = ['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'];
const HI_DAYS_SHORT = ['रवि','सोम','मंगल','बुध','गुरु','शुक्र','शनि'];
const BOOKING_WINDOW_DAYS = 60;

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function DateSheet({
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

const styles = StyleSheet.create({
  calHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, paddingBottom: 12 },
  calArrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: Radii.pill },
  calArrowOff: { opacity: 0.3 },
  calMonth: { fontFamily: Typography.semiBold, fontSize: 18, color: Colors.ink },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  calWeekday: { fontFamily: Typography.regular, fontSize: 12, color: Colors.inkMuted },
  calDay: { width: 42, height: 42, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
  calToday: { backgroundColor: Colors.primaryTint },
  calDayText: { fontFamily: Typography.semiBold, fontSize: 17, color: Colors.ink },
  calDayOff: { color: Colors.inkMuted, opacity: 0.45 },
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
  payTitle: { fontFamily: Typography.bold, fontSize: 22, color: Colors.ink },
  payCancel: { height: Sizes.controlSm, alignItems: 'center', justifyContent: 'center' },
  payCancelText: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.inkSecondary },
});
