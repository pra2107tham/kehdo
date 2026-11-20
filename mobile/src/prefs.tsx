// What the user has chosen about how the app talks to them.
//
// ponytail: in memory, so these reset when the app restarts. Persisting them
// needs a storage module and therefore a native rebuild — add
// @react-native-async-storage/async-storage and load/save in the provider.
import React, { createContext, useContext, useMemo, useState } from 'react';

export type Lang = 'hi' | 'mr';

type Prefs = {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Read replies out loud. Off is a real need: people use this on a bus. */
  voiceReplies: boolean;
  setVoiceReplies: (v: boolean) => void;
  /** Speaking rate for read-aloud, 0.8 slow … 1.15 brisk. */
  speechRate: number;
  setSpeechRate: (r: number) => void;
};

const Ctx = createContext<Prefs | null>(null);

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>('hi');
  const [voiceReplies, setVoiceReplies] = useState(true);
  const [speechRate, setSpeechRate] = useState(0.95);
  const value = useMemo(
    () => ({ lang, setLang, voiceReplies, setVoiceReplies, speechRate, setSpeechRate }),
    [lang, voiceReplies, speechRate]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs(): Prefs {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePrefs outside PrefsProvider');
  return v;
}
