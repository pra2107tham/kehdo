// The web build has no voice backend, so this plays a scripted booking with
// the same shape as useVoiceSession. Tap the orb = "I've finished speaking";
// a chip, a typed line or a spoken answer all just move the script on.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { OrbState, Turn, UiReply } from './useVoiceSession';

type Beat = { said: string; steps: string[]; reply: UiReply };

const PNR = '8412330071'; // matches MOCK_TICKETS_DATA[0], so the ticket screen finds it

export const SCRIPT: Beat[] = [
  {
    said: 'दादर से तिरुपति जाना है',
    steps: ['find_stations: दादर', 'find_stations: तिरुपति'],
    reply: {
      type: 'single_choice',
      text: 'ठीक है, दादर से तिरुपति। किस दिन जाना है?',
      options: [
        { label: 'शनिवार, 5 दिसंबर', value: '2026-12-05' },
        { label: 'रविवार, 6 दिसंबर', value: '2026-12-06' },
        { label: 'दूसरी तारीख', value: 'PICK_DATE' },
      ],
    },
  },
  {
    said: 'पाँच दिसंबर',
    steps: ['search_trains: DR → TPTY'],
    reply: {
      type: 'list',
      text: '5 दिसंबर को ये ट्रेनें मिलीं। कौन सी चाहिए?',
      items: [
        { value: '11021', title: 'चालुक्य एक्सप्रेस (11021)', subtitle: '15:35 → 15:10 · 23 घं 35 मि', badge: 'सीट है' },
        { value: '11027', title: 'मुंबई–चेन्नई मेल (11027)', subtitle: '23:55 → 05:20 · 29 घं 25 मि', badge: 'वेटिंग 12' },
      ],
    },
  },
  {
    said: 'चालुक्य एक्सप्रेस',
    steps: ['get_fares: 11021'],
    reply: {
      type: 'single_choice',
      text: 'कौन सी क्लास में जाएँगे?',
      options: [
        { label: 'स्लीपर · ₹565', value: 'SL' },
        { label: 'एसी 3 टियर · ₹1,485', value: '3A' },
        { label: 'एसी 2 टियर · ₹2,140', value: '2A' },
      ],
    },
  },
  {
    said: 'एसी थ्री टियर',
    steps: ['get_passengers'],
    reply: {
      type: 'single_choice',
      text: 'टिकट किसके लिए है?',
      options: [
        { label: 'सुनीता शर्मा (62)', value: 'p1' },
        { label: 'राजेश शर्मा (65)', value: 'p2' },
      ],
    },
  },
  {
    said: 'मम्मी के लिए, सुनीता शर्मा',
    steps: ['check_fare: 3A × 1'],
    reply: {
      type: 'single_choice',
      text: 'एक बार देख लीजिए, सब सही है?',
      journey: {
        train: 'चालुक्य एक्सप्रेस (11021)',
        from_station: 'दादर',
        to_station: 'तिरुपति',
        date: 'शनिवार, 5 दिसंबर',
        travel_class: 'एसी 3 टियर',
        passengers: ['सुनीता शर्मा (62)'],
        fare: 1485,
      },
      options: [
        { label: 'हाँ, बुक कीजिए', value: 'CONFIRM' },
        { label: 'कुछ बदलना है', value: 'CHANGE' },
      ],
    },
  },
];

const DONE: UiReply = { type: 'text', text: `टिकट बुक हो गया! आपका PNR ${PNR} है।` };

export function useDemoSession(_lang: string) {
  const [micOn, setMicOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [partial, setPartial] = useState('');
  const [steps, setSteps] = useState<string[]>([]);
  const [booked, setBooked] = useState<string | null>(null);
  const beat = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const seal = (t: Turn): Turn => (t.kind === 'reply' && !t.answered ? { ...t, answered: true } : t);

  // The agent's half of a beat: think out loud in step chips, then answer.
  const respond = useCallback((next: Beat | null) => {
    setMicOn(false);
    setBusy(true);
    const chips = next ? next.steps : ['book_ticket'];
    chips.forEach((c, i) => at(500 + i * 600, () => setSteps((s) => [...s, c])));
    at(700 + chips.length * 600, () => {
      setBusy(false);
      setSteps([]);
      setSpeaking(true);
      setTurns((t) => [...t.map(seal), { kind: 'reply', reply: next ? next.reply : DONE, answered: false }]);
      if (next) beat.current += 1;
      at(1400, () => {
        setSpeaking(false);
        if (next) setMicOn(true);
        else setBooked(PNR);
      });
    });
  }, []);

  // A user turn the agent answers with the next beat (or, past the end, the booking).
  const answer = useCallback(
    (text: string) => {
      setTurns((t) => [...t.map(seal), { kind: 'user', text }]);
      respond(SCRIPT[beat.current] ?? null);
    },
    [respond]
  );

  // Speaking: the words type out like a live transcript, then become a bubble.
  const speak = useCallback(() => {
    // Past the review, saying yes books it, as speaking does in the real app.
    const line = SCRIPT[beat.current]?.said ?? 'हाँ, बुक कीजिए';
    const words = line.split(' ');
    words.forEach((_, i) => at(i * 220, () => setPartial(words.slice(0, i + 1).join(' '))));
    at(words.length * 220 + 300, () => {
      setPartial('');
      answer(line);
    });
  }, [answer]);

  const say = useCallback((text: string) => answer(text), [answer]);
  const choose = useCallback((_v: string, label?: string) => answer(label ?? _v), [answer]);
  const confirm = useCallback(() => {
    setTurns((t) => t.map(seal));
    beat.current = SCRIPT.length;
    respond(null);
  }, [respond]);
  const startMic = useCallback(async () => setMicOn(true), []);
  const stopMic = useCallback(async () => {
    if (busy || speaking || partial) return;
    setMicOn(false);
    speak();
  }, [busy, speaking, partial, speak]);
  const interrupt = useCallback(() => setSpeaking(false), []);

  const orb: OrbState = speaking ? 'speaking' : busy ? 'thinking' : micOn || partial ? 'listening' : 'idle';

  return useMemo(
    () => ({
      connected: true,
      micOn,
      orb,
      level: partial ? 0.6 : 0,
      turns,
      partial,
      agentPartial: '',
      steps,
      error: null as string | null,
      booked,
      say,
      choose,
      confirm,
      reconnect: () => {},
      startMic,
      stopMic,
      interrupt,
    }),
    [micOn, orb, partial, turns, steps, booked, say, choose, confirm, startMic, stopMic, interrupt]
  );
}
