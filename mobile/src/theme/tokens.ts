import { Easing } from 'react-native-reanimated';

export const Colors = {
  bg: '#FBFAF7',
  surface: '#FFFFFF',
  surfaceMuted: '#F3F2EE',

  // Google Brand Palette
  blue: '#1A73E8',
  blueLight: '#4285F4',
  blueTint: '#E8F0FE',
  red: '#EA4335',
  redTint: '#FCE8E6',
  yellow: '#FBBC05',
  yellowText: '#9A6700',
  yellowTint: '#FEF7E0',
  green: '#34A853',
  greenText: '#137333',
  greenTint: '#E6F4EA',

  // Text
  ink: '#1F1F1F',
  inkSecondary: '#5F6368',
  inkMuted: '#80868B',
};

export const Radii = {
  card: 28,
  sheet: 32,
  tile: 20,
  pill: 999,
};

// One vertical scale for the whole app. Tuned so the densest screen (S3, four
// train cards) fits an 851dp viewport without scrolling — every other screen
// uses the same numbers so cards and buttons match across the flow.
export const Sizes = {
  cardPadding: 14, // inner padding of every surface card
  cardGap: 8, // vertical gap between stacked cards
  control: 52, // filled primary buttons
  controlSm: 44, // icon buttons, chips, secondary pills
  input: 48, // text inputs — keep >= 48 for touch targets
};

export const Typography = {
  regular: 'NotoSansDevanagari_400Regular',
  medium: 'NotoSansDevanagari_500Medium',
  semiBold: 'NotoSansDevanagari_600SemiBold',
  bold: 'NotoSansDevanagari_700Bold',
};

// Material 3 Emphasized Easing
export const M3Easing = {
  emphasizedDecelerate: Easing.bezier(0.05, 0.7, 0.1, 1.0),
  emphasizedAccelerate: Easing.bezier(0.3, 0.0, 0.8, 0.15),
  standard: Easing.bezier(0.2, 0.0, 0.0, 1.0),
};
