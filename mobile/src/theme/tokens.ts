import { Easing } from 'react-native-reanimated';

// Three layers, so a screen reads as depth rather than as a flat wall of
// cards: the canvas grounds it, a surface lifts the thing you act on, and an
// inset strip holds the detail inside it (a PNR, a fare line, a route).
export const Colors = {
  bg: '#F6F3EC', // layer 0 — warm cream canvas
  surface: '#FFFFFF', // layer 1 — elevated cards
  inset: '#F1EDE3', // layer 2 — nested strips inside a card
  border: '#E5E0D4',
  hairline: '#E8E3D8',
  surfaceMuted: '#F1EDE3',

  // Brand: forest green acts, royal blue is the user's own voice.
  primary: '#1F4D3A',
  primaryTint: '#E3EEE6',
  blue: '#2F5BEA',
  blueLight: '#5B7FF0',
  blueTint: '#E6EDFD',
  red: '#EA4335',
  redTint: '#FCE8E6',
  yellow: '#FBBC05',
  yellowText: '#9A6700',
  yellowTint: '#FEF7E0',
  green: '#2E8B57',
  greenText: '#1F6B45',
  greenTint: '#DFF2E6',

  // Text
  redText: '#C5221F',

  ink: '#1C2420',
  inkSecondary: '#55605A',
  inkMuted: '#848C86',
};

// Status colours are a meaning, not a decoration: green is a seat you will
// get, yellow is one you might, red is one you do not have yet.
export const Tone = {
  green: { bg: Colors.greenTint, text: Colors.greenText },
  yellow: { bg: Colors.yellowTint, text: Colors.yellowText },
  red: { bg: Colors.redTint, text: Colors.redText },
  blue: { bg: Colors.primaryTint, text: Colors.primary },
} as const;

export type ToneName = keyof typeof Tone;

export const Radii = {
  card: 20,
  cardLg: 28,
  sheet: 32,
  tile: 20,
  inset: 14,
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
  // Devanagari font family (Noto Sans Devanagari)
  regular: 'NotoSansDevanagari_400Regular',
  medium: 'NotoSansDevanagari_500Medium',
  semiBold: 'NotoSansDevanagari_600SemiBold',
  bold: 'NotoSansDevanagari_700Bold',

  // Smooth modern geometric font for Latin / numbers / PNR / fares (Plus Jakarta Sans)
  latinRegular: 'PlusJakartaSans_400Regular',
  latinMedium: 'PlusJakartaSans_500Medium',
  latinSemiBold: 'PlusJakartaSans_600SemiBold',
  latinBold: 'PlusJakartaSans_700Bold',
};

// Material 3 Emphasized Easing
export const M3Easing = {
  emphasizedDecelerate: Easing.bezier(0.05, 0.7, 0.1, 1.0),
  emphasizedAccelerate: Easing.bezier(0.3, 0.0, 0.8, 0.15),
  standard: Easing.bezier(0.2, 0.0, 0.0, 1.0),
};
