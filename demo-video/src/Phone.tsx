// The device: real screenshots of one real booking, made entirely by voice.
//
// A 1264x2780 portrait screenshot shown whole inside a 1080-tall frame can only
// ever be ~460px wide, which left the app tiny beside the copy. So each shot is
// instead scaled up and cropped to the part that matters — the conversation —
// and the glass is wide enough to actually read the Hindi.
import React from "react";
import { Img, interpolate, Easing, staticFile } from "remotion";
import { Colors, GLASS, SHOT, T } from "./theme";
import { Cursor, useSeconds } from "./ui";

// The image is drawn at the glass width; this is how tall it then is, and how
// much of it hangs below the crop.
const FULL_H = (GLASS.w * SHOT.h) / SHOT.w;
const SLACK = FULL_H - GLASS.h;

// `focus` is how far down the screenshot the crop sits: 0 pins the top of the
// phone screen, 1 the bottom. Picked per shot so the bubbles, card or ticket
// land in frame rather than the status bar or empty space below.
const SHOTS = [
  { at: 0.0, src: "1-language.jpg", focus: 0.1 },
  { at: 3.2, src: "2-home.jpg", focus: 0.12 },
  { at: 6.8, src: "3-ask.jpg", focus: 0.05 },
  { at: 13.5, src: "4-trains.jpg", focus: 0.2 },
  { at: 21.0, src: "5-card.jpg", focus: 0.3 },
  { at: 25.5, src: "6-confirm.jpg", focus: 0.24 },
  { at: 32.6, src: "7-ticket.jpg", focus: 0.1 },
];

const FADE = 0.4;

// Taps, as a fraction of the whole screenshot. The flow is voice-driven, so
// these are only the four places a finger actually touches it.
const HIT: Record<string, [number, number]> = {
  next: [0.5, 0.952], // आगे बढ़िए on the language screen
  mic: [0.5, 0.328], // the orb on home
  today: [0.3, 0.431], // the आज date chip
  book: [0.3, 0.645], // हाँ, बुक कीजिए
};

// Off the right edge: between taps the pointer is clipped away entirely rather
// than sitting on top of the screen the viewer is reading.
const PARK: [number, number] = [1.2, 0.5];

const TAPS = [2.9, 6.4, 13.1, 32.0];

const PATH: Array<[number, [number, number], number]> = [
  [0, PARK, 0.1],
  [2.3, PARK, 0.1],
  [2.75, HIT.next, 0.1],
  [3.5, PARK, 0.1],
  [5.8, PARK, 0.12],
  [6.25, HIT.mic, 0.12],
  [7.0, PARK, 0.12],
  [12.5, PARK, 0.05],
  [12.95, HIT.today, 0.05],
  [13.7, PARK, 0.05],
  [31.4, PARK, 0.24],
  [31.85, HIT.book, 0.24],
  [32.6, PARK, 0.24],
  [T.end, PARK, 0.24],
];

// A tap is aimed at a spot on the screenshot, but the pointer is drawn in the
// cropped view, so every y has to come back up by however much was scrolled off.
const keys = PATH.map(([at, [fx, fy], focus]) => ({
  at,
  x: fx * GLASS.w,
  y: fy * FULL_H - focus * SLACK,
}));

export const Phone: React.FC = () => {
  const t = useSeconds();

  const intro = interpolate(t, [0.2, 1.4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.05, 0.7, 0.1, 1),
  });
  const outro = interpolate(t, [T.s7 - 0.3, T.s7 + 0.9], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.3, 0, 0.1, 1),
  });

  return (
    <div
      style={{
        width: GLASS.w + 20,
        height: GLASS.h + 20,
        opacity: intro * (1 - outro),
        scale: String(0.96 + intro * 0.04 - outro * 0.08),
        translate: `0px ${(1 - intro) * 36 + outro * 26}px`,
        borderRadius: 42,
        padding: 10,
        background: "linear-gradient(160deg, #27364F 0%, #0D1726 100%)",
        boxShadow:
          "0 50px 130px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.22)",
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: 34,
          overflow: "hidden",
          background: Colors.bg,
          position: "relative",
        }}
      >
        {SHOTS.map((s, i) => {
          const next = SHOTS[i + 1];
          const shown =
            i === 0
              ? 1
              : interpolate(t, [s.at, s.at + FADE], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
          // Keep a shot painted under its successor until that one is opaque,
          // so a cross-fade never flashes the bare background between them.
          if (shown === 0 || (next && t > next.at + FADE)) return null;
          return (
            <Img
              key={s.src}
              src={staticFile(`shots/${s.src}`)}
              style={{
                position: "absolute",
                left: 0,
                top: -s.focus * SLACK,
                width: GLASS.w,
                height: FULL_H,
                opacity: shown,
              }}
            />
          );
        })}

        <Cursor t={t} keys={keys} taps={TAPS} />
      </div>
    </div>
  );
};
