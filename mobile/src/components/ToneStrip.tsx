import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HelpCircle } from 'lucide-react-native';
import { Radii, Tone, Typography, type ToneName } from '../theme/tokens';

export type ToneStripProps = {
  text: string;
  tone: ToneName;
  onExplain?: () => void;
};

export function ToneStrip({ text, tone, onExplain }: ToneStripProps) {
  const { bg, text: fg } = Tone[tone];
  return (
    <View style={[s.root, { backgroundColor: bg }]}>
      <Text style={[s.text, { color: fg }]} numberOfLines={2}>
        {text}
      </Text>
      {onExplain ? (
        <Pressable onPress={onExplain} hitSlop={6}>
          <HelpCircle size={14} color={fg} />
        </Pressable>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radii.inset,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  text: {
    flex: 1,
    fontFamily: Typography.semiBold,
    fontSize: 13,
  },
});
