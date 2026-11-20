import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Colors } from '../theme/tokens';

const CIRCLE = 14;

/**
 * Boarding-pass style tear line: two half-circles cut into the card edges
 * with a dashed line running between them.
 */
export function PerforatedDivider() {
  return (
    <View style={s.root}>
      <View style={s.circle} />
      <View style={s.line} />
      <View style={[s.circle, s.circleRight]} />
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 20,
    overflow: 'visible',
  },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginLeft: -7,
  },
  circleRight: {
    marginLeft: 0,
    marginRight: -7,
  },
  line: {
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    borderStyle: 'dashed',
  },
});
