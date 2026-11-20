// The journey being put together, shared by the tap screens.
//
// It is deliberately separate from the voice session: the agent has its own
// state on the server. What these screens must not do is disagree with it —
// both book through the same endpoint, so the ticket is the same ticket.
import React, { createContext, useContext, useMemo, useState } from 'react';
import type { Passenger, Train, TrainClass } from './api';
import { MOCK_TRAINS_DATA, MOCK_PASSENGERS_DATA } from './mockData';

export type Draft = {
  fromCode: string;
  fromName: string;
  toCode: string;
  toName: string;
  /** YYYY-MM-DD — the only date format that reaches the service. */
  date: string;
  train: Train | null;
  travelClass: TrainClass | null;
  passengers: Passenger[];
};

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY: Draft = {
  fromCode: 'DR',
  fromName: 'दादर',
  toCode: 'TPTY',
  toName: 'तिरुपति',
  date: today(),
  train: MOCK_TRAINS_DATA[0],
  travelClass: MOCK_TRAINS_DATA[0].classes[1], // 3A
  passengers: [MOCK_PASSENGERS_DATA[0]],
};

type Store = { draft: Draft; set: (patch: Partial<Draft>) => void; reset: () => void };
const Ctx = createContext<Store | null>(null);

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const value = useMemo(
    () => ({
      draft,
      set: (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch })),
      reset: () => setDraft({ ...EMPTY, date: today() }),
    }),
    [draft]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBooking(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('useBooking outside BookingProvider');
  return v;
}

/** What the journey costs: the fare the tool quoted, times the travellers. */
export const total = (d: Draft) =>
  (d.travelClass?.fare ?? 0) * Math.max(d.passengers.length, 1);
