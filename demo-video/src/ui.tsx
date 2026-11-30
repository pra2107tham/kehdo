// The Kehdo app, redrawn as video markup: the same tokens, the same copy, the
// same card shapes as mobile/. Everything here is laid out in device dp and
// scaled once by <Phone>, so the numbers match the React Native source.
import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { loadFont as loadDeva } from "@remotion/google-fonts/NotoSansDevanagari";
import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { Colors, DEVICE } from "./theme";

export const deva = loadDeva().fontFamily;
export const jakarta = loadJakarta().fontFamily;

/** Seconds elapsed, for components that key off the global timeline. */
export const useSeconds = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};

/** 0 → 1 over `dur` seconds starting at `at`, eased like the app's motion. */
export const rise = (t: number, at: number, dur = 0.45) =>
  interpolate(t, [at, at + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.05, 0.7, 0.1, 1),
  });

// --- small pieces -----------------------------------------------------------

export const Orb: React.FC<{ size: number; spin?: number }> = ({
  size,
  spin = 0,
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: 999,
      rotate: `${spin}deg`,
      background: `conic-gradient(from 0deg, ${Colors.blue}, ${Colors.green}, ${Colors.yellow}, ${Colors.red}, ${Colors.blue})`,
      boxShadow: `0 0 ${size * 0.35}px rgba(26,115,232,0.35)`,
    }}
  />
);

const TrainGlyph: React.FC<{ size: number; color: string }> = ({
  size,
  color,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect
      x="4"
      y="3"
      width="16"
      height="13"
      rx="3"
      stroke={color}
      strokeWidth="1.7"
    />
    <path d="M4 10h16" stroke={color} strokeWidth="1.7" />
    <circle cx="8.5" cy="13" r="1.1" fill={color} />
    <circle cx="15.5" cy="13" r="1.1" fill={color} />
    <path
      d="M7 16l-2 4M17 16l2 4"
      stroke={color}
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </svg>
);

export const AgentBubble: React.FC<{ text: string; t: number; at: number }> = ({
  text,
  t,
  at,
}) => {
  const p = rise(t, at);
  return (
    <div
      style={{
        display: "flex",
        gap: 8,
        alignItems: "flex-end",
        opacity: p,
        translate: `0px ${(1 - p) * 14}px`,
      }}
    >
      <Orb size={26} />
      <div
        style={{
          maxWidth: 264,
          background: Colors.surface,
          border: `1px solid ${Colors.hairline}`,
          borderRadius: 18,
          borderBottomLeftRadius: 6,
          padding: "10px 13px",
          fontFamily: deva,
          fontSize: 15,
          lineHeight: 1.45,
          color: Colors.ink,
        }}
      >
        {text}
      </div>
    </div>
  );
};

export const UserBubble: React.FC<{ text: string; t: number; at: number }> = ({
  text,
  t,
  at,
}) => {
  const p = rise(t, at);
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "flex-end",
        opacity: p,
        translate: `0px ${(1 - p) * 14}px`,
      }}
    >
      <div
        style={{
          maxWidth: 270,
          background: Colors.blue,
          borderRadius: 18,
          borderBottomRightRadius: 6,
          padding: "10px 13px",
          fontFamily: deva,
          fontSize: 15,
          lineHeight: 1.45,
          color: "#FFFFFF",
        }}
      >
        {text}
      </div>
    </div>
  );
};

export const Chips: React.FC<{
  options: string[];
  t: number;
  at: number;
  /** index of the option the cursor presses, and when */
  pressed?: number;
  pressAt?: number;
}> = ({ options, t, at, pressed, pressAt }) => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: 7, paddingLeft: 34 }}>
    {options.map((o, i) => {
      const p = rise(t, at + i * 0.07);
      const hit =
        pressed === i && pressAt !== undefined
          ? interpolate(t, [pressAt, pressAt + 0.12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          : 0;
      return (
        <div
          key={o}
          style={{
            opacity: p,
            translate: `0px ${(1 - p) * 10}px`,
            scale: 1 - hit * 0.05,
            background: hit > 0.5 ? Colors.blue : Colors.blueTint,
            color: hit > 0.5 ? "#FFFFFF" : Colors.blue,
            border: `1px solid ${hit > 0.5 ? Colors.blue : "#D2E3FC"}`,
            borderRadius: 999,
            padding: "8px 13px",
            fontFamily: deva,
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          {o}
        </div>
      );
    })}
  </div>
);

export const TrainCard: React.FC<{ t: number; at: number; hit?: number }> = ({
  t,
  at,
  hit = -99,
}) => {
  const p = rise(t, at);
  const press = interpolate(t, [hit, hit + 0.14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        marginLeft: 34,
        opacity: p,
        translate: `0px ${(1 - p) * 14}px`,
        scale: 1 - press * 0.03,
        background: Colors.surface,
        border: `1px solid ${press > 0.5 ? Colors.blue : Colors.border}`,
        borderRadius: 20,
        padding: 13,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 9,
        }}
      >
        <TrainGlyph size={18} color={Colors.blue} />
        <div
          style={{
            fontFamily: deva,
            fontSize: 15,
            fontWeight: 700,
            color: Colors.ink,
          }}
        >
          12955 · जयपुर सुपरफास्ट
        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontFamily: jakarta,
          fontSize: 13,
          color: Colors.inkSecondary,
        }}
      >
        <span>BDTS 17:55</span>
        <span style={{ color: Colors.inkMuted }}>13h 40m</span>
        <span>JP 07:35</span>
      </div>
      <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
        <Pill tone="green" label="SL · ₹615" />
        <Pill tone="yellow" label="3A · ₹1650" />
      </div>
    </div>
  );
};

const Pill: React.FC<{ tone: "green" | "yellow"; label: string }> = ({
  tone,
  label,
}) => (
  <div
    style={{
      background: tone === "green" ? Colors.greenTint : Colors.yellowTint,
      color: tone === "green" ? Colors.greenText : Colors.yellowText,
      borderRadius: 999,
      padding: "5px 10px",
      fontFamily: jakarta,
      fontSize: 12,
      fontWeight: 600,
    }}
  >
    {label}
  </div>
);

// --- the review card, the one screen this whole demo is about ---------------

const Field: React.FC<{ label: string; value: string }> = ({
  label,
  value,
}) => (
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "7px 0",
      borderTop: `1px solid ${Colors.hairline}`,
    }}
  >
    <span style={{ fontFamily: deva, fontSize: 13, color: Colors.inkMuted }}>
      {label}
    </span>
    <span
      style={{
        fontFamily: deva,
        fontSize: 14,
        fontWeight: 600,
        color: Colors.ink,
      }}
    >
      {value}
    </span>
  </div>
);

export const JourneyCard: React.FC<{
  t: number;
  at: number;
  inset?: number;
}> = ({ t, at, inset = 34 }) => {
  const p = rise(t, at, 0.55);
  return (
    <div
      style={{
        marginLeft: inset,
        opacity: p,
        translate: `0px ${(1 - p) * 20}px`,
        scale: 0.96 + p * 0.04,
        background: Colors.surface,
        border: `1px solid ${Colors.border}`,
        borderRadius: 20,
        padding: 13,
        boxShadow: "0 10px 30px rgba(15,32,66,0.10)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 10,
        }}
      >
        <TrainGlyph size={18} color={Colors.ink} />
        <div
          style={{
            fontFamily: deva,
            fontSize: 15,
            fontWeight: 700,
            color: Colors.ink,
          }}
        >
          12955 · जयपुर सुपरफास्ट
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          background: Colors.blueTint,
          borderRadius: 14,
          padding: "10px 12px",
          marginBottom: 6,
        }}
      >
        <div>
          <div
            style={{ fontFamily: deva, fontSize: 11, color: Colors.blueLight }}
          >
            कहाँ से
          </div>
          <div
            style={{
              fontFamily: deva,
              fontSize: 13,
              fontWeight: 700,
              color: Colors.blue,
            }}
          >
            बांद्रा टर्मिनस (BDTS)
          </div>
        </div>
        <div style={{ alignSelf: "center", color: Colors.blue, fontSize: 15 }}>
          →
        </div>
        <div style={{ textAlign: "right" }}>
          <div
            style={{ fontFamily: deva, fontSize: 11, color: Colors.blueLight }}
          >
            कहाँ तक
          </div>
          <div
            style={{
              fontFamily: deva,
              fontSize: 13,
              fontWeight: 700,
              color: Colors.blue,
            }}
          >
            जयपुर जंक्शन (JP)
          </div>
        </div>
      </div>

      <Field label="तारीख़" value="21 नवंबर 2026" />
      <Field label="क्लास" value="स्लीपर (SL)" />
      <Field label="यात्री (1)" value="प्रथम · 22 वर्ष · पुरुष" />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: Colors.greenTint,
          borderRadius: 14,
          padding: "10px 12px",
          marginTop: 8,
        }}
      >
        <span
          style={{
            fontFamily: deva,
            fontSize: 13,
            fontWeight: 600,
            color: Colors.greenText,
          }}
        >
          कुल किराया
        </span>
        <span
          style={{
            fontFamily: jakarta,
            fontSize: 20,
            fontWeight: 700,
            color: Colors.greenText,
          }}
        >
          ₹615
        </span>
      </div>
    </div>
  );
};

// --- phone chrome -----------------------------------------------------------

export const Header: React.FC<{ title: string; count?: string }> = ({
  title,
  count,
}) => (
  <div
    style={{
      height: 54,
      flexShrink: 0,
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: "0 14px",
      background: Colors.surface,
      borderBottom: `1px solid ${Colors.hairline}`,
    }}
  >
    <span style={{ fontSize: 18, color: Colors.ink }}>←</span>
    <span
      style={{
        fontFamily: deva,
        fontSize: 17,
        fontWeight: 700,
        color: Colors.ink,
      }}
    >
      {title}
    </span>
    {count ? (
      <span
        style={{
          background: Colors.blueTint,
          color: Colors.blue,
          borderRadius: 999,
          padding: "2px 8px",
          fontFamily: jakarta,
          fontSize: 11,
          fontWeight: 700,
        }}
      >
        {count}
      </span>
    ) : null}
    <span style={{ flex: 1 }} />
    <span
      style={{
        fontFamily: deva,
        fontSize: 13,
        color: Colors.inkSecondary,
        background: Colors.inset,
        border: `1px solid ${Colors.border}`,
        borderRadius: 999,
        padding: "4px 10px",
      }}
    >
      हिन्दी
    </span>
  </div>
);

export const Dock: React.FC<{ listening: boolean; t: number }> = ({
  listening,
  t,
}) => {
  const pulse = 1 + (listening ? Math.sin(t * 7) * 0.05 : 0);
  return (
    <div
      style={{
        height: 92,
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-around",
        background: Colors.surface,
        borderTop: `1px solid ${Colors.hairline}`,
      }}
    >
      <DockLabel text="टाइप करें" />
      <div style={{ textAlign: "center", scale: String(pulse) }}>
        <Orb size={56} spin={t * 40} />
        <div
          style={{
            fontFamily: deva,
            fontSize: 11,
            color: listening ? Colors.blue : Colors.inkMuted,
            marginTop: 4,
            fontWeight: 600,
          }}
        >
          {listening ? "सुन रहा हूँ…" : "बोलिए"}
        </div>
      </div>
      <DockLabel text="समझाइए" />
    </div>
  );
};

const DockLabel: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ textAlign: "center", width: 70 }}>
    <div
      style={{
        width: 38,
        height: 38,
        borderRadius: 12,
        background: Colors.inset,
        border: `1px solid ${Colors.border}`,
        margin: "0 auto 4px",
      }}
    />
    <div style={{ fontFamily: deva, fontSize: 11, color: Colors.inkMuted }}>
      {text}
    </div>
  </div>
);

/** Listening indicator the real screen shows under the header. */
export const ListeningStrip: React.FC<{ t: number }> = ({ t }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 6,
      padding: "8px 14px 0",
    }}
  >
    <div
      style={{
        width: 7,
        height: 7,
        borderRadius: 999,
        background: Colors.green,
        opacity: 0.5 + 0.5 * Math.sin(t * 6),
      }}
    />
    <span style={{ fontFamily: deva, fontSize: 12, color: Colors.inkMuted }}>
      सुन रहा हूँ…
    </span>
  </div>
);

// --- the cursor -------------------------------------------------------------

type Key = { at: number; x: number; y: number };

/** A pointer that travels between keyframes in device space and taps on arrival. */
export const Cursor: React.FC<{ t: number; keys: Key[]; taps: number[] }> = ({
  t,
  keys,
  taps,
}) => {
  const xs = keys.map((k) => k.x);
  const ys = keys.map((k) => k.y);
  const ts = keys.map((k) => k.at);
  const x = interpolate(t, ts, xs, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.4, 0, 0.1, 1),
  });
  const y = interpolate(t, ts, ys, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.4, 0, 0.1, 1),
  });
  const press = taps.reduce(
    (acc, tap) =>
      Math.max(
        acc,
        interpolate(t, [tap - 0.06, tap, tap + 0.14], [0, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      ),
    0,
  );
  const ripple = taps.reduce(
    (acc, tap) =>
      Math.max(
        acc,
        interpolate(t, [tap, tap + 0.5], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }) *
          (t > tap && t < tap + 0.5 ? 1 : 0),
      ),
    0,
  );

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        pointerEvents: "none",
      }}
    >
      {ripple > 0 ? (
        <div
          style={{
            position: "absolute",
            left: -22 - ripple * 14,
            top: -22 - ripple * 14,
            width: 44 + ripple * 28,
            height: 44 + ripple * 28,
            borderRadius: 999,
            border: `2px solid ${Colors.blue}`,
            opacity: (1 - ripple) * 0.7,
          }}
        />
      ) : null}
      <div
        style={{
          position: "absolute",
          left: -16,
          top: -16,
          width: 32,
          height: 32,
          borderRadius: 999,
          background: "rgba(26,115,232,0.22)",
          border: "2px solid rgba(26,115,232,0.85)",
          scale: String(1 - press * 0.25),
        }}
      />
    </div>
  );
};

// --- payment + ticket -------------------------------------------------------

export const PaymentSheet: React.FC<{ t: number; at: number }> = ({
  t,
  at,
}) => {
  const p = rise(t, at, 0.4);
  const dots = Math.floor((t - at) * 3) % 4;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: Colors.bg,
        translate: `0px ${(1 - p) * DEVICE.h}px`,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Header title="भुगतान" />
      <div style={{ padding: 14, display: "grid", gap: 10 }}>
        <JourneyCard t={t} at={at + 0.15} inset={0} />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: Colors.blueTint,
            border: `1px solid #D2E3FC`,
            borderRadius: 20,
            padding: 14,
          }}
        >
          <span
            style={{
              fontFamily: deva,
              fontSize: 14,
              fontWeight: 600,
              color: Colors.blue,
            }}
          >
            कुल राशि
          </span>
          <span
            style={{
              fontFamily: jakarta,
              fontSize: 22,
              fontWeight: 700,
              color: Colors.blue,
            }}
          >
            ₹615
          </span>
        </div>
      </div>
      <span style={{ flex: 1 }} />
      <div style={{ padding: 14 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            marginBottom: 10,
            fontFamily: deva,
            fontSize: 12,
            color: Colors.greenText,
          }}
        >
          यह डेमो है — असली पैसा नहीं कटेगा।
        </div>
        <div
          style={{
            height: 52,
            borderRadius: 999,
            background: Colors.blue,
            color: "#FFFFFF",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: deva,
            fontSize: 15,
            fontWeight: 700,
          }}
        >
          भुगतान हो रहा है{".".repeat(dots)}
        </div>
      </div>
    </div>
  );
};

export const TicketScreen: React.FC<{ t: number; at: number }> = ({
  t,
  at,
}) => {
  const p = rise(t, at, 0.4);
  const tick = rise(t, at + 0.25, 0.5);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: Colors.bg,
        opacity: p,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Header title="आपका टिकट" />
      <div style={{ padding: 14, display: "grid", gap: 10 }}>
        <div style={{ textAlign: "center", paddingTop: 6 }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 999,
              background: Colors.greenTint,
              margin: "0 auto",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              scale: String(0.7 + tick * 0.3),
            }}
          >
            <span style={{ fontSize: 30, color: Colors.greenText }}>✓</span>
          </div>
          <div
            style={{
              fontFamily: deva,
              fontSize: 17,
              fontWeight: 700,
              color: Colors.ink,
              marginTop: 8,
            }}
          >
            टिकट कन्फर्म हो गया
          </div>
        </div>

        <div
          style={{
            background: Colors.surface,
            border: `1px solid ${Colors.border}`,
            borderRadius: 20,
            padding: 14,
          }}
        >
          <div
            style={{ fontFamily: deva, fontSize: 12, color: Colors.inkMuted }}
          >
            PNR
          </div>
          <div
            style={{
              fontFamily: jakarta,
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: 2,
              color: Colors.ink,
            }}
          >
            8495470277
          </div>
          <div
            style={{
              height: 1,
              background: Colors.hairline,
              margin: "10px 0",
            }}
          />
          <div
            style={{
              fontFamily: deva,
              fontSize: 14,
              fontWeight: 700,
              color: Colors.ink,
            }}
          >
            12955 · जयपुर सुपरफास्ट
          </div>
          <div
            style={{
              fontFamily: jakarta,
              fontSize: 13,
              color: Colors.inkSecondary,
              marginTop: 4,
            }}
          >
            BDTS → JP · 21 Nov 2026 · SL
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
            <Pill tone="green" label="CONFIRMED" />
            <Pill tone="green" label="B2 · berth 20 lower" />
          </div>
        </div>
      </div>
    </div>
  );
};
