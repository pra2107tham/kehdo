// The app's own tokens, copied from mobile/src/theme/tokens.ts so the mockup
// and the shipping app cannot drift apart.
export const Colors = {
  bg: "#EEF2F6",
  surface: "#FFFFFF",
  inset: "#F6F8FB",
  border: "#E4E9F1",
  hairline: "#E3E8EF",

  blue: "#1A73E8",
  blueLight: "#4285F4",
  blueTint: "#E8F0FE",
  red: "#EA4335",
  redTint: "#FCE8E6",
  yellow: "#FBBC05",
  yellowText: "#9A6700",
  yellowTint: "#FEF7E0",
  green: "#34A853",
  greenText: "#137333",
  greenTint: "#E6F4EA",
  redText: "#C5221F",

  ink: "#1F242D",
  inkSecondary: "#525B6B",
  inkMuted: "#788292",
};

// The stage behind the phone — darker than the app so the device reads as lit.
export const Stage = {
  bg: "#0B1220",
  bgSoft: "#111C31",
  text: "#FFFFFF",
  textSoft: "#9FB0C9",
  accent: "#8AB4F8",
};

// The phone glass, at the aspect ratio of the real captures (1264x2780), so a
// screenshot fills it without being stretched. Cursor positions are written as
// fractions of this box, which keeps them valid whatever size it is drawn at.
export const SHOT = { w: 1264, h: 2780 };
// Kept for the mockup components in ui.tsx that are still imported for their
// fonts and helpers.
export const DEVICE = { w: 390, h: 650 };
// The visible glass. Wider than a whole portrait screenshot would allow,
// because each shot is cropped to its conversation rather than shown entire —
// that is what makes the Hindi readable at 1080p.
export const GLASS = { w: 756, h: 1040 };

// The whole timeline in seconds, in one place: the scene copy, the voiceover
// and the phone all read these, so moving a beat moves everything with it.
export const T = {
  s1: 0,
  s2: 5.4,
  s3: 11.0,
  s4: 17.4,
  s5: 23.9,
  s6: 31.4,
  s7: 37.0,
  end: 40.4,
};

export const SCENES = [
  { id: "01", from: T.s1, to: T.s2 },
  { id: "02", from: T.s2, to: T.s3 },
  { id: "03", from: T.s3, to: T.s4 },
  { id: "04", from: T.s4, to: T.s5 },
  { id: "05", from: T.s5, to: T.s6 },
  { id: "06", from: T.s6, to: T.s7 },
  { id: "07", from: T.s7, to: T.end },
] as const;
