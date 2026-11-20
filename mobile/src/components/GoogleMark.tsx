import React from 'react';
import { StyleSheet, View } from 'react-native';

export type GoogleMarkProps = {
  size?: number;
};

/**
 * Compact 4-Dot Google Brand Mark:
 * Blue (#4285F4), Red (#EA4335), Yellow (#FBBC05), Green (#34A853).
 */
export function GoogleMark({ size = 14 }: GoogleMarkProps) {
  const dot = Math.max(4, Math.floor(size / 2) - 1);
  return (
    <View style={[styles.grid, { width: size, height: size }]}>
      <View style={styles.row}>
        <View style={[styles.dot, { width: dot, height: dot, backgroundColor: '#4285F4' }]} />
        <View style={[styles.dot, { width: dot, height: dot, backgroundColor: '#EA4335' }]} />
      </View>
      <View style={styles.row}>
        <View style={[styles.dot, { width: dot, height: dot, backgroundColor: '#FBBC05' }]} />
        <View style={[styles.dot, { width: dot, height: dot, backgroundColor: '#34A853' }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
  },
  row: {
    flexDirection: 'row',
    gap: 2,
  },
  dot: {
    borderRadius: 999,
  },
});
