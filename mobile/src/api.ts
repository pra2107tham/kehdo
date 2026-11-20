// Everything the tap screens read. They go through the gateway, which proxies
// the tools service, so a screen can never show different data from the one
// the voice agent is working with.
const BASE = (process.env.EXPO_PUBLIC_GATEWAY_URL ?? 'ws://localhost:8000').replace(
  /^ws/,
  'http'
);

export type Ticket = {
  pnr: string;
  train_no: string;
  name: string;
  local?: string | null;
  date: string;
  from_code: string;
  to_code: string;
  travel_class: string;
  status: string;
  from_local?: string;
  to_local?: string;
  coach?: string;
  berths?: string[];
  total_fare?: number;
  passengers?: { name: string; age: number; gender: string }[];
};

export type StationStop = {
  code: string;
  name: string;
  local: string | null;
  time: string;
};

export type TrainInfo = {
  train_no: string;
  name: string;
  local?: string | null;
  from_code: string;
  to_code: string;
  dep: string;
  arr: string;
  duration: string;
  distance_km: number;
  halts: number;
  runs_on: boolean[];
  route: StationStop[];
  classes: TrainClass[];
};

export type TrainClass = {
  code: string;
  label: string;
  local?: string;
  fare: number;
  availability: string;
};

export type LiveStation = {
  code: string;
  name: string;
  local: string | null;
  scheduled: string;
  expected: string;
  state: 'passed' | 'current' | 'upcoming';
};

export type LiveStatus = {
  train_no: string;
  name: string;
  local?: string | null;
  late_minutes: number;
  position: string;
  stations: LiveStation[];
};

export type Passenger = {
  id: string;
  name: string;
  local: string;
  age: number;
  gender: string;
  id_type: string;
  berth: string;
};

export type Station = {
  code: string;
  name: string;
  local: string | null;
  city: string;
  city_local: string;
};

export type Train = {
  train_no: string;
  name: string;
  local?: string | null;
  from_code: string;
  to_code: string;
  dep: string;
  arr: string;
  duration: string;
  date: string;
  classes: TrainClass[];
};

async function get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const qs = new URLSearchParams(params).toString();
  const r = await fetch(`${BASE}/api/${path}${qs ? `?${qs}` : ''}`);
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json();
}

export const fetchTickets = (user = 'me') =>
  get<{ tickets: Ticket[] }>('tickets', { user }).then((r) => r.tickets ?? []);

export const fetchTrainInfo = (trainNo: string) =>
  get<TrainInfo>('train', { train_no: trainNo });

export const fetchLiveStatus = (trainNo: string) =>
  get<LiveStatus>('live', { train_no: trainNo });

export const fetchPnr = (pnr: string) => get<Ticket & { error?: string }>('pnr', { pnr });

export const fetchPassengers = (user = 'me') =>
  get<{ passengers: Passenger[] }>('passengers', { user }).then((r) => r.passengers ?? []);

export const findStations = (q: string) =>
  get<{ candidates: Station[] }>('stations', { q }).then((r) => r.candidates ?? []);

export const searchTrains = (from: string, to: string, date: string) =>
  get<{ trains: Train[] }>('trains', { from, to, date }).then((r) => r.trains ?? []);
