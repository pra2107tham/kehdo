import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Train } from 'lucide-react-native';
import { Colors, Typography } from '../theme/tokens';

export type DottedRouteRailProps = {
  fromName: string;
  fromCode: string;
  toName: string;
  toCode: string;
  dep?: string;
  arr?: string;
  duration?: string;
};

export function DottedRouteRail({
  fromName,
  fromCode,
  toName,
  toCode,
  dep,
  arr,
  duration,
}: DottedRouteRailProps) {
  return (
    <View style={s.root}>
      {/* Left column — departure */}
      <View style={s.col}>
        {dep ? <Text style={s.time}>{dep}</Text> : null}
        <Text style={s.name} numberOfLines={1}>
          {fromName}
        </Text>
        <Text style={s.code}>{fromCode}</Text>
      </View>

      {/* Center column — duration + visual rail */}
      <View style={s.center}>
        {duration ? <Text style={s.duration}>{duration}</Text> : null}
        <View style={s.rail}>
          <View style={s.dotGrey} />
          <View style={s.line} />
          <View style={s.trainCircle}>
            <Train size={12} color={Colors.primary} />
          </View>
          <View style={s.line} />
          <View style={s.dotBlue} />
        </View>
      </View>

      {/* Right column — arrival */}
      <View style={[s.col, s.colRight]}>
        {arr ? <Text style={s.time}>{arr}</Text> : null}
        <Text style={s.name} numberOfLines={1}>
          {toName}
        </Text>
        <Text style={s.code}>{toCode}</Text>
      </View>
    </View>
  );
}

const DOT = 6;
const TRAIN_CIRCLE = 22;

const s = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  /* Station columns */
  col: { alignItems: 'flex-start', flexShrink: 0, maxWidth: '30%' },
  colRight: { alignItems: 'flex-end' },
  time: { fontFamily: Typography.latinBold, fontSize: 17, color: Colors.ink },
  name: { fontFamily: Typography.semiBold, fontSize: 14, color: Colors.ink },
  code: { fontFamily: Typography.latinSemiBold, fontSize: 12, color: Colors.inkMuted },

  /* Center rail */
  center: { flex: 1, alignItems: 'center', marginHorizontal: 8 },
  duration: {
    fontFamily: Typography.latinMedium,
    fontSize: 11,
    color: Colors.inkMuted,
    marginBottom: 4,
  },
  rail: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  dotGrey: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: Colors.border,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  trainCircle: {
    width: TRAIN_CIRCLE,
    height: TRAIN_CIRCLE,
    borderRadius: TRAIN_CIRCLE / 2,
    backgroundColor: Colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotBlue: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: Colors.primary,
  },
});
