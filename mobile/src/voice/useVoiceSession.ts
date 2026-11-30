// The live voice loop: mic -> gateway -> agent -> speaker + screens.
// Wire protocol is documented in backend/gateway/main.py.
//
// One audio stack both ways: react-native-audio-api. AudioRecorder gives us
// 16 kHz mono PCM straight from the hardware (no codec in the path, which is
// what Gemini Live wants), and AudioBufferQueueSourceNode plays the agent's
// 24 kHz reply back gaplessly as chunks arrive.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioBufferQueueSourceNode,
  AudioContext,
  AudioManager,
  AudioRecorder,
} from 'react-native-audio-api';

import { GATEWAY_WS as GATEWAY } from '../gateway';
import type { Journey } from '../components/JourneyCard';

const MIC_RATE = 16000;
const AGENT_RATE = 24000;
const CHUNK_SECONDS = 0.1;

// The emulator (and any laptop demo on speakers) has no echo cancellation, so
// the agent would hear itself and talk forever. Half duplex: stop sending mic
// frames while the agent speaks. Barge-in is then the orb tap, not the voice.
// On a real phone with a headset, set this false to get spoken barge-in back.
const HALF_DUPLEX = true;

// Tuning, not logic. TAIL_MS is how long the speaker and the room keep
// sounding after the last sample; WATCHDOG_MS is how far real playback may lag
// the estimate before we accept that the end-of-audio event is never coming.
// Both are physical, so both want checking on a real handset, not reasoning.
const TAIL_MS = 400;
const WATCHDOG_MS = 3000;

export type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking';

export type UiOption = { label: string; value: string };
export type UiItem = {
  value: string;
  title: string;
  subtitle?: string;
  badge?: string;
  note?: string;
};
export type UiReply = {
  type: 'text' | 'single_choice' | 'multi_choice' | 'list';
  text: string;
  options?: UiOption[];
  items?: UiItem[];
  /** Present on the review turn only: the booking as fields, not prose. */
  journey?: Journey;
};

// One timeline, so a reply's buttons stay where they were asked instead of
// floating at the bottom: old ones go inert, only the last one is answerable.
export type Turn =
  | { kind: 'user'; text: string }
  | { kind: 'reply'; reply: UiReply; answered: boolean };

const seal = (t: Turn): Turn => (t.kind === 'reply' && !t.answered ? { ...t, answered: true } : t);

function toInt16(samples: Float32Array): ArrayBuffer {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    out[i] = s < -1 ? -32768 : s > 1 ? 32767 : Math.round(s * 32767);
  }
  return out.buffer;
}

function toFloat32(pcm: ArrayBuffer): Float32Array<ArrayBuffer> {
  const ints = new Int16Array(pcm);
  const out = new Float32Array(ints.length);
  for (let i = 0; i < ints.length; i++) out[i] = ints[i] / 32768;
  return out;
}

export function useVoiceSession(lang: string, user = 'demo') {
  const [connected, setConnected] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [partial, setPartial] = useState('');
  const [agentPartial, setAgentPartial] = useState('');
  const [steps, setSteps] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [level, setLevel] = useState(0);
  // The PNR of a booking that just went through, which opens the ticket.
  const [booked, setBooked] = useState('');

  const ws = useRef<WebSocket | null>(null);
  const sessionId = useRef<string | null>(null);
  const recorder = useRef<AudioRecorder | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const queue = useRef<AudioBufferQueueSourceNode | null>(null);
  // The mic is gated while the agent speaks (HALF_DUPLEX), so "is it still
  // speaking" has to be right — and it has to be the audio hardware saying
  // so, not a guess about it. `speakingNow` is set when audio is queued and
  // cleared only by the queue's own end-of-audio event. `speakingUntil` is a
  // wall-clock estimate kept for one purpose: a watchdog, for the case where
  // that event never fires and would leave the microphone deaf for good.
  //
  // Releasing the gate on the estimate is what leaked: when real playback
  // lagged it, the mic opened over the speaker, and the agent's own voice came
  // back as a user turn full of half-words.
  const speakingNow = useRef(false);
  const quietUntil = useRef(0);
  const speakingUntil = useRef(0);
  const micOnRef = useRef(false);
  const sent = useRef(0);
  const loudest = useRef(0);

  // --- agent audio out -------------------------------------------------------
  const play = useCallback((pcm: ArrayBuffer) => {
    const audio = ctx.current;
    if (!audio) return;
    const samples = toFloat32(pcm);
    if (!samples.length) return;

    // One queue node for the whole session: start() may only be called once
    // per node, so building a second one while the first still has audio in
    // it puts two voices on the speaker at the same time.
    if (!queue.current) {
      const q = audio.createBufferQueueSource();
      q.connect(audio.destination);
      q.onbufferended = ({ isLastBufferInQueue }) => {
        if (!isLastBufferInQueue) return;
        speakingNow.current = false;
        speakingUntil.current = 0;
        // The speaker is still decaying and the room still ringing; without
        // this the first thing the mic hears is the end of the agent.
        quietUntil.current = Date.now() + TAIL_MS;
        setSpeaking(false);
      };
      q.start();
      queue.current = q;
    }
    const buffer = audio.createBuffer(1, samples.length, AGENT_RATE);
    buffer.copyToChannel(samples, 0);
    queue.current.enqueueBuffer(buffer);

    const now = Date.now();
    const base = Math.max(now, speakingUntil.current);
    speakingUntil.current = base + (samples.length / AGENT_RATE) * 1000;
    speakingNow.current = true;
    setSpeaking(true);
  }, []);

  // Barge-in: drop what is queued but keep the node, because a stopped one
  // can never be started again.
  const stopPlayback = useCallback(() => {
    queue.current?.clearBuffers();
    speakingNow.current = false;
    speakingUntil.current = 0;
    quietUntil.current = 0; // the user asked for the floor; give it to them
    setSpeaking(false);
  }, []);

  // Watchdog only, for a queue event that never arrives at all. The slack is
  // generous on purpose: this firing while audio is still playing is the bug
  // it used to cause, so it must lose every race against a real event.
  useEffect(() => {
    const id = setInterval(() => {
      if (speakingNow.current && Date.now() >= speakingUntil.current + WATCHDOG_MS) {
        console.log('[kehdo] playback watchdog: no end-of-queue event');
        speakingNow.current = false;
        speakingUntil.current = 0;
        quietUntil.current = Date.now() + TAIL_MS;
        setSpeaking(false);
      }
    }, 150);
    return () => clearInterval(id);
  }, []);

  // --- socket ---------------------------------------------------------------
  // A dropped socket must not end the journey. We retry with backoff and hand
  // the session id back, so ADK replays the conversation into the new live
  // connection and the agent carries on where it stopped.
  const retry = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const attempt = useRef(0);
  const openRef = useRef<() => void>(() => {});
  const stopped = useRef(false);

  useEffect(() => {
    ctx.current = new AudioContext({ sampleRate: AGENT_RATE });
    stopped.current = false;

    const open = () => {
      clearTimeout(retry.current);
      const url = new URL(`${GATEWAY}/ws/voice`);
      url.searchParams.set('user', user);
      url.searchParams.set('lang', lang);
      if (sessionId.current) url.searchParams.set('session', sessionId.current);

      const socket = new WebSocket(url.toString());
      socket.binaryType = 'arraybuffer';
      ws.current = socket;

      socket.onopen = () => {
        attempt.current = 0;
        setConnected(true);
        setError(null);
      };
      socket.onclose = () => {
        setConnected(false);
        if (stopped.current) return;
        const wait = Math.min(500 * 2 ** attempt.current++, 8000);
        setError(attempt.current > 2 ? 'फिर से जोड़ रहा हूँ…' : null);
        retry.current = setTimeout(open, wait);
      };
      socket.onerror = () => {
        // onclose follows and schedules the retry; don't double-report.
      };
      socket.onmessage = (event) => {
        if (typeof event.data !== 'string') {
          play(event.data as ArrayBuffer);
          return;
        }
        const msg = JSON.parse(event.data);
        switch (msg.type) {
          case 'session':
            sessionId.current = msg.id;
            break;
          case 'transcript': {
            const live = msg.role === 'user' ? setPartial : setAgentPartial;
            if (msg.partial) {
              live((p: string) => p + msg.text);
            } else {
              live('');
              // Only the user's words become a bubble of their own. What the
              // agent says is audio; its screen text arrives as ui_reply, and
              // rendering both showed every answer twice (AGENTS.md §3: the
              // screen comes from ui_reply and nothing else).
              if (msg.role === 'user') {
                // Speaking an answer settles the open question just as a tap
                // does, so its buttons must stop being live.
                setTurns((t) => [...t.map(seal), { kind: 'user', text: msg.text }]);
              }
            }
            break;
          }
          case 'step':
            setSteps((s2) => [...s2, msg.detail ? `${msg.tool}: ${msg.detail}` : msg.tool]);
            break;
          case 'ui_reply':
            setTurns((t) => [...t.map(seal), { kind: 'reply', reply: msg.reply, answered: false }]);
            setSteps([]);
            setAgentPartial('');
            break;
          case 'booked':
            setBooked(msg.pnr);
            break;
          case 'status':
            setBusy(msg.value === 'IN_PROGRESS');
            break;
          case 'interrupted':
            stopPlayback();
            break;
          case 'error':
            setError(msg.message);
            break;
        }
      };
    };

    openRef.current = open;
    open();

    return () => {
      stopped.current = true;
      clearTimeout(retry.current);
      ws.current?.close();
      ws.current = null;
    };
  }, [lang, user, play, stopPlayback]);

  // Manual retry, for when the automatic one has given up or the user is impatient.
  const reconnect = useCallback(() => {
    attempt.current = 0;
    setError(null);
    ws.current?.close();
    openRef.current();
  }, []);

  // --- mic in ---------------------------------------------------------------
  const startMic = useCallback(async () => {
    if (micOnRef.current) return;
    try {
      const perm = await AudioManager.requestRecordingPermissions();
      console.log('[kehdo] mic permission:', perm);
      if (perm !== 'Granted') {
        setError('माइक की अनुमति नहीं मिली');
        return;
      }
      try {
        // Deliberately NOT android.mode 'inCommunication': that moves capture to
        // Android's phone-call path, whose AGC and noise suppression are tuned for
        // intelligible calls, not for a recogniser. The plain mic path keeps more
        // of the phonemes Hindi and Marathi recognition needs. Echo is handled by
        // HALF_DUPLEX above instead.
        AudioManager.setSystemOptions({
          ios: {
            category: 'playAndRecord',
            mode: 'voiceChat',
            options: ['defaultToSpeaker', 'allowBluetoothHFP'],
          },
        });
        await AudioManager.setAudioSessionActivity(true);
      } catch (e) {
        console.log('[kehdo] audio session warning:', String(e));
      }

      const rec = new AudioRecorder();
      const cb = rec.onAudioReady(
        { sampleRate: MIC_RATE, bufferLength: MIC_RATE * CHUNK_SECONDS, channelCount: 1 },
        ({ buffer }) => {
          if (ws.current?.readyState !== WebSocket.OPEN) return;
          if (HALF_DUPLEX && (speakingNow.current || Date.now() < quietUntil.current))
            return;
          const samples = buffer.getChannelData(0);
          ws.current.send(toInt16(samples));
          // ponytail: temporary level meter, delete once the mic is trusted.
          sent.current += 1;
          let peak = 0;
          for (let i = 0; i < samples.length; i++) {
            const a = Math.abs(samples[i]);
            if (a > peak) peak = a;
          }
          if (peak > loudest.current) loudest.current = peak;
          // Drive the orb: 3 updates a second is enough to look alive without
          // re-rendering on every 100 ms buffer.
          if (sent.current % 3 === 0) setLevel(peak);
          if (sent.current % 20 === 0) {
            console.log(
              `[kehdo] mic ${sent.current} frames sent, loudest ${(loudest.current * 100).toFixed(1)}%`
            );
            loudest.current = 0;
          }
        }
      );
      if (cb?.status === 'error') {
        console.log('[kehdo] onAudioReady failed:', cb.message);
        setError(cb.message);
        return;
      }
      const started = await rec.start();
      console.log('[kehdo] recorder start:', JSON.stringify(started));
      if (started.status === 'error') {
        setError(started.message);
        return;
      }
      recorder.current = rec;
      micOnRef.current = true;
      setMicOn(true);
    } catch (e) {
      // Never let this fail silently: a dead mic looks exactly like a working
      // one that nobody is speaking into.
      console.log('[kehdo] startMic threw:', String(e));
      setError(`माइक चालू नहीं हुआ: ${String(e)}`);
    }
  }, []);

  const stopMic = useCallback(async () => {
    micOnRef.current = false;
    setMicOn(false);
    setLevel(0);
    const rec = recorder.current;
    recorder.current = null;
    if (!rec) return;
    await rec.stop();
    rec.clearOnAudioReady();
    await AudioManager.setAudioSessionActivity(false).catch(() => {});
  }, []);

  useEffect(() => () => void stopMic(), [stopMic]);

  // --- app -> agent ---------------------------------------------------------
  const post = useCallback((payload: object) => {
    if (ws.current?.readyState === WebSocket.OPEN) ws.current.send(JSON.stringify(payload));
  }, []);

  const say = useCallback((text: string) => post({ type: 'text', text }), [post]);
  const choose = useCallback(
    (value: string, label?: string) => {
      setTurns((t) => [
        ...t.map(seal),
        // A tap is an answer: it has to appear in the conversation like a
        // spoken one, or the screen looks as if nothing happened.
        { kind: 'user', text: label ?? value },
      ]);
      stopPlayback(); // a tap answers the question; stop talking over the user
      post({ type: 'choice', value });
    },
    [post, stopPlayback]
  );

  const confirm = useCallback(() => {
    setTurns((t) => t.map(seal));
    stopPlayback();
    post({ type: 'confirm' });
  }, [post, stopPlayback]);

  const orb: OrbState = speaking ? 'speaking' : busy ? 'thinking' : micOn ? 'listening' : 'idle';

  return useMemo(
    () => ({
      connected,
      micOn,
      orb,
      level,
      turns,
      partial,
      agentPartial,
      steps,
      error,
      booked,
      say,
      choose,
      confirm,
      reconnect,
      startMic,
      stopMic,
      interrupt: stopPlayback,
    }),
    [connected, micOn, orb, level, turns, partial, agentPartial, steps, error, booked, say, choose, confirm, reconnect, startMic, stopMic, stopPlayback]
  );
}
