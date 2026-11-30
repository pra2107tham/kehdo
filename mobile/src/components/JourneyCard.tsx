// The review, as a card. One component, two places: inside the conversation
// where the agent asks for confirmation, and on the payment screen that the
// tap lands on — so the figures a user agreed to are the figures they pay.
//
// Before this, the agent wrote the whole booking into one sentence and the
// payment screen printed that sentence. The amount had to be scraped back out
// of it with a regex, which missed "3155 ₹" because it only matched a leading
// symbol. Fields instead of prose: nothing to parse, nothing to miss.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CalendarDays, IndianRupee, Train, User } from 'lucide-react-native';
import { Colors, Radii, Typography } from '../theme/tokens';
import { rupees } from '../format';

export type Journey = {
  train: string;
  from_station: string;
  to_station: string;
  date: string;
  travel_class: string;
  passengers: string[];
  fare: number;
};

export function JourneyCard({ journey: j }: { journey: Journey }) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Train size={16} color={Colors.primary} />
        <Text style={styles.train} numberOfLines={2}>
          {j.train}
        </Text>
      </View>

      <View style={styles.route}>
        <View style={styles.end}>
          <Text style={styles.endLabel}>कहाँ से</Text>
          <Text style={styles.endName}>{j.from_station}</Text>
        </View>
        <Text style={styles.arrow}>→</Text>
        <View style={[styles.end, styles.endRight]}>
          <Text style={styles.endLabel}>कहाँ तक</Text>
          <Text style={[styles.endName, styles.endNameRight]}>{j.to_station}</Text>
        </View>
      </View>

      <Field icon={<CalendarDays size={15} color={Colors.inkSecondary} />} label="तारीख़">
        {j.date}
      </Field>
      <Field icon={<Train size={15} color={Colors.inkSecondary} />} label="क्लास">
        {j.travel_class}
      </Field>
      <Field
        icon={<User size={15} color={Colors.inkSecondary} />}
        label={`यात्री (${j.passengers.length})`}
      >
        {j.passengers.join('\n')}
      </Field>

      <View style={styles.fareRow}>
        <View style={styles.fareLabelRow}>
          <IndianRupee size={16} color={Colors.greenText} />
          <Text style={styles.fareLabel}>कुल किराया</Text>
        </View>
        <Text style={styles.fare}>{rupees(j.fare)}</Text>
      </View>
    </View>
  );
}

function Field({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: string;
}) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldLabel}>
        {icon}
        <Text style={styles.fieldLabelText}>{label}</Text>
      </View>
      <Text style={styles.fieldValue}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 10,
    marginVertical: 6,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  train: { flex: 1, fontFamily: Typography.bold, fontSize: 16, color: Colors.ink },

  route: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.primaryTint,
    borderRadius: Radii.tile,
    padding: 12,
  },
  end: { flex: 1, gap: 2 },
  endRight: { alignItems: 'flex-end' },
  endLabel: { fontFamily: Typography.regular, fontSize: 12, color: Colors.inkMuted },
  endName: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.ink },
  endNameRight: { textAlign: 'right' },
  arrow: { fontFamily: Typography.bold, fontSize: 18, color: Colors.primary },

  field: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  fieldLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fieldLabelText: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkSecondary },
  fieldValue: {
    flex: 1,
    textAlign: 'right',
    fontFamily: Typography.semiBold,
    fontSize: 15,
    color: Colors.ink,
    lineHeight: 22,
  },

  fareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.greenTint,
    borderRadius: Radii.tile,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginTop: 2,
  },
  fareLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fareLabel: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.greenText },
  fare: { fontFamily: Typography.bold, fontSize: 22, color: Colors.greenText },
});
