// Kehdo product demo. The phone runs as one continuous take; the copy, the
// narration and the subtitles are per-scene sequences on top of it.
import React from "react";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Audio } from "@remotion/media";
import { Phone } from "./Phone";
import { Stage, T } from "./theme";
import { deva, jakarta, rise, useSeconds } from "./ui";

const LINES: Record<string, string> = {
  "01": "Booking a train in India still means forms, English, and a dozen taps.",
  "02": "With Kehdo, you just say it — in Hindi, Marathi, or a mix of both.",
  "03": "A Gemini Live agent does the rest. It matched Mumbai to the right station out of nearly nine thousand.",
  "04": "Every answer comes back as something you can tap. Nothing to type, nothing to read in English.",
  "05": "Before any money moves, the whole journey returns as a card — train, route, date, passenger, fare.",
  "06": "Confirm, pay, done. Median agent response: under one second.",
  "07": "Kehdo. Say it, and it is booked.",
};

const SCENE_COPY = [
  {
    id: "01",
    kicker: "VOICE-FIRST RAIL BOOKING",
    head: "Kehdo",
    sub: "Speak, instead of filling in a form.",
    stat: null as string | null,
  },
  {
    id: "02",
    kicker: "SPEAK",
    head: "Say it in your language.",
    sub: "Hindi, Marathi, or the mix people actually use",
    stat: null,
  },
  {
    id: "03",
    kicker: "UNDERSTAND",
    head: "It knows which station you meant.",
    sub: "\u201CNagpur se\u201D \u2192 \u0928\u093E\u0917\u092A\u0941\u0930 \u091C\u0902\u0915\u094D\u0936\u0928 (NGP)",
    stat: "8,990 stations \u00B7 96% matched top-1",
  },
  {
    id: "04",
    kicker: "ANSWER",
    head: "Every reply is tappable.",
    sub: "One schema-checked tool draws every screen",
    stat: null,
  },
  {
    id: "05",
    kicker: "CONFIRM",
    head: "The whole journey, as a card.",
    sub: "Train \u00B7 route \u00B7 date \u00B7 passenger \u00B7 fare",
    stat: null,
  },
  {
    id: "06",
    kicker: "BOOK",
    head: "Confirm. Booked.",
    sub: "Money needs a token only a real tap can mint",
    stat: "median agent turn 0.96 s",
  },
];

const Backdrop: React.FC = () => {
  const t = useSeconds();
  return (
    <AbsoluteFill style={{ background: Stage.bg }}>
      <div
        style={{
          position: "absolute",
          left: -200,
          top: -260,
          width: 1200,
          height: 1200,
          borderRadius: 999,
          background:
            "radial-gradient(circle, rgba(26,115,232,0.30) 0%, rgba(26,115,232,0) 65%)",
          translate: `${Math.sin(t * 0.3) * 24}px ${Math.cos(t * 0.25) * 20}px`,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: -320,
          bottom: -380,
          width: 1300,
          height: 1300,
          borderRadius: 999,
          background:
            "radial-gradient(circle, rgba(52,168,83,0.22) 0%, rgba(52,168,83,0) 62%)",
          translate: `${Math.cos(t * 0.22) * 26}px ${Math.sin(t * 0.3) * 22}px`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(120deg, rgba(11,18,32,0) 40%, rgba(11,18,32,0.85) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

const SceneCopy: React.FC<{
  kicker: string;
  head: string;
  sub: string;
  stat: string | null;
}> = ({ kicker, head, sub, stat }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <div
      style={{
        position: "absolute",
        left: 96,
        top: 300,
        width: 600,
        color: Stage.text,
      }}
    >
      <div
        style={{
          opacity: rise(t, 0, 0.4),
          translate: `0px ${(1 - rise(t, 0, 0.4)) * 16}px`,
          fontFamily: jakarta,
          fontSize: 26,
          fontWeight: 700,
          letterSpacing: 6,
          color: Stage.accent,
          marginBottom: 22,
        }}
      >
        {kicker}
      </div>
      <div
        style={{
          opacity: rise(t, 0.12, 0.5),
          translate: `0px ${(1 - rise(t, 0.12, 0.5)) * 22}px`,
          fontFamily: jakarta,
          fontSize: head.length < 10 ? 104 : 50,
          fontWeight: 800,
          lineHeight: 1.1,
          letterSpacing: head.length < 10 ? -3 : -0.8,
        }}
      >
        {head}
      </div>
      <div
        style={{
          opacity: rise(t, 0.26, 0.5),
          translate: `0px ${(1 - rise(t, 0.26, 0.5)) * 18}px`,
          fontFamily: jakarta,
          fontSize: 23,
          lineHeight: 1.45,
          color: Stage.textSoft,
          marginTop: 18,
        }}
      >
        {sub}
      </div>
      {stat ? (
        <div
          style={{
            display: "inline-block",
            opacity: rise(t, 0.6, 0.5),
            translate: `0px ${(1 - rise(t, 0.6, 0.5)) * 14}px`,
            marginTop: 24,
            padding: "10px 18px",
            borderRadius: 999,
            border: "1px solid rgba(138,180,248,0.45)",
            background: "rgba(26,115,232,0.16)",
            fontFamily: jakarta,
            fontSize: 19,
            fontWeight: 700,
            color: "#CFE0FF",
          }}
        >
          {stat}
        </div>
      ) : null}
    </div>
  );
};

const Subtitle: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = rise(frame / fps, 0, 0.3);
  return (
    <div
      style={{
        position: "absolute",
        left: 96,
        bottom: 64,
        width: 620,
        opacity: p,
        translate: `0px ${(1 - p) * 10}px`,
        background: "rgba(5,10,20,0.72)",
        border: "1px solid rgba(255,255,255,0.10)",
        borderRadius: 16,
        padding: "14px 18px",
        fontFamily: jakarta,
        fontSize: 22,
        lineHeight: 1.4,
        color: "#EAF1FF",
      }}
    >
      {text}
    </div>
  );
};

const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const p = rise(t, 0.15, 0.6);
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        background: `rgba(11,18,32,${0.55 + p * 0.4})`,
      }}
    >
      <div style={{ textAlign: "center", opacity: p }}>
        <div
          style={{
            fontFamily: jakarta,
            fontSize: 190,
            fontWeight: 800,
            letterSpacing: -6,
            color: "#FFFFFF",
            scale: String(0.94 + p * 0.06),
          }}
        >
          Kehdo
        </div>
        <div
          style={{
            fontFamily: deva,
            fontSize: 58,
            color: Stage.accent,
            marginTop: 4,
          }}
        >
          बोलिए — टिकट हो गया।
        </div>
        <div
          style={{
            display: "flex",
            gap: 14,
            justifyContent: "center",
            marginTop: 52,
            opacity: rise(t, 0.9, 0.5),
          }}
        >
          {["Gemini 3.8 Live", "Google ADK", "MCP", "Cloud Run", "Expo"].map(
            (s) => (
              <span
                key={s}
                style={{
                  fontFamily: jakarta,
                  fontSize: 27,
                  fontWeight: 600,
                  color: "#BBD1F5",
                  border: "1px solid rgba(138,180,248,0.35)",
                  borderRadius: 999,
                  padding: "12px 22px",
                }}
              >
                {s}
              </span>
            ),
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Kehdo: React.FC = () => {
  const { fps } = useVideoConfig();
  const bounds = [T.s1, T.s2, T.s3, T.s4, T.s5, T.s6, T.s7, T.end];

  return (
    <AbsoluteFill>
      <Backdrop />

      <AbsoluteFill
        style={{ alignItems: "flex-end", justifyContent: "center" }}
      >
        <div style={{ marginRight: 110 }}>
          <Phone />
        </div>
      </AbsoluteFill>

      {SCENE_COPY.map((s, i) => (
        <Sequence
          key={s.id}
          name={`Copy ${s.id}`}
          from={Math.round(bounds[i] * fps)}
          durationInFrames={Math.round((bounds[i + 1] - bounds[i]) * fps)}
          layout="none"
        >
          <SceneCopy
            kicker={s.kicker}
            head={s.head}
            sub={s.sub}
            stat={s.stat}
          />
        </Sequence>
      ))}

      <Sequence
        name="Outro"
        from={Math.round(T.s7 * fps)}
        durationInFrames={Math.round((T.end - T.s7) * fps)}
        layout="none"
      >
        <Outro />
      </Sequence>

      {Object.keys(LINES).map((id, i) => (
        <Sequence
          key={id}
          name={`VO ${id}`}
          from={Math.round(bounds[i] * fps)}
          durationInFrames={Math.round((bounds[i + 1] - bounds[i]) * fps)}
          layout="none"
        >
          <Audio src={staticFile(`vo/${id}.mp3`)} volume={1} />
          {id === "07" ? null : <Subtitle text={LINES[id]} />}
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
