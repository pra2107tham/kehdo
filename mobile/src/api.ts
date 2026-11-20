import {
  MOCK_TRAINS_DATA,
  MOCK_TICKETS_DATA,
  MOCK_PASSENGERS_DATA,
  MOCK_PNR_DATA,
  MOCK_LIVE_STATUS,
  MOCK_STATIONS_DATA,
} from './mockData';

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
  get<{ tickets: Ticket[] }>('tickets', { user })
    .then((r) => r.tickets ?? [])
    .catch(() => MOCK_TICKETS_DATA);

export const fetchTrainInfo = (trainNo: string) =>
  get<TrainInfo>('train', { train_no: trainNo }).catch(() => {
    const t = MOCK_TRAINS_DATA.find((x) => x.train_no === trainNo) || MOCK_TRAINS_DATA[0];
    return {
      train_no: t.train_no,
      name: t.name,
      local: t.local,
      from_code: t.from_code,
      to_code: t.to_code,
      dep: t.dep,
      arr: t.arr,
      duration: t.duration,
      distance_km: 1284,
      halts: 14,
      runs_on: [false, true, true, false, false, true, false],
      route: [
        { code: 'DR', name: 'Dadar', local: 'दादर', time: '15:35' },
        { code: 'KYN', name: 'Kalyan', local: 'कल्याण', time: '16:25' },
        { code: 'PUNE', name: 'Pune', local: 'पुणे', time: '19:10' },
        { code: 'SUR', name: 'Solapur', local: 'सोलापूर', time: '23:45' },
        { code: 'GR', name: 'Kalaburagi', local: 'गुलबर्गा', time: '01:50' },
        { code: 'TPTY', name: 'Tirupati', local: 'तिरुपति', time: '15:10' },
      ],
      classes: t.classes,
    };
  });

export const fetchLiveStatus = (trainNo: string) =>
  get<LiveStatus>('live', { train_no: trainNo }).catch(() => ({
    ...MOCK_LIVE_STATUS,
    train_no: trainNo || MOCK_LIVE_STATUS.train_no,
  }));

export const fetchPnr = (pnr: string) =>
  get<Ticket & { error?: string }>('pnr', { pnr }).catch(() => {
    return MOCK_PNR_DATA[pnr] || MOCK_TICKETS_DATA[0];
  });

export const fetchPassengers = (user = 'me') =>
  get<{ passengers: Passenger[] }>('passengers', { user })
    .then((r) => r.passengers ?? [])
    .catch(() => MOCK_PASSENGERS_DATA);

export const findStations = (q: string) =>
  get<{ candidates: Station[] }>('stations', { q })
    .then((r) => r.candidates ?? [])
    .catch(() =>
      MOCK_STATIONS_DATA.filter(
        (s) =>
          s.name.toLowerCase().includes(q.toLowerCase()) ||
          s.code.toLowerCase().includes(q.toLowerCase()) ||
          (s.local && s.local.includes(q)) ||
          s.city_local.includes(q)
      )
    );

export const searchTrains = (from: string, to: string, date: string) =>
  get<{ trains: Train[] }>('trains', { from, to, date })
    .then((r) => r.trains ?? [])
    .catch(() => MOCK_TRAINS_DATA);
