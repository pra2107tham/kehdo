// Mock train data for the UI build. Real stations/timetables come from datameet/railways
// via the rail service later (docs/01-architecture.md §11) — shape kept close to
// search_trains output so swapping the source is a fetch, not a refactor.
// No react-native imports here on purpose: this file stays runnable under plain node.

// Mirrors SamjhaoTopic in src/components/SamjhaoSheet.tsx. Duplicated as a literal union
// so this module imports nothing from the app.
export type Topic = 'RAC' | 'WL' | 'TATKAL' | 'CLASS';

export interface Availability {
  kind: 'confirmed' | 'rac' | 'waitlist';
  /** Plain-language wording per docs/04-screen-specs.md S3. Never a percentage. */
  text: string;
  topic: Topic;
}

export interface TrainClass {
  code: string;
  label: string;
  fare: number;
  availability: Availability;
}

export interface Train {
  no: string;
  name: string;
  /** 24h "HH:MM" */
  dep: string;
  arr: string;
  duration: string;
  fromCode: string;
  fromName: string;
  toCode: string;
  toName: string;
  classes: TrainClass[];
}

const CONFIRMED: Availability = {
  kind: 'confirmed',
  text: 'कन्फर्म सीट उपलब्ध है',
  topic: 'CLASS',
};
const RAC: Availability = {
  kind: 'rac',
  text: 'RAC: बैठने की जगह मिलेगी, सोने की बर्थ बाद में',
  topic: 'RAC',
};
const WAITLIST: Availability = {
  kind: 'waitlist',
  text: 'Waitlist: अभी सीट नहीं, कन्फर्म हो सकती है',
  topic: 'WL',
};

// Demo path: Mumbai cluster -> Tirupati (AGENTS.md §1, §7). Four different Mumbai
// origins on purpose, so the cross-station merge story is visible in the results list.
//
// NOT VERIFIED: train numbers, names and timings below are plausible placeholders,
// not checked against real timetables. The datameet/railways import replaces them
// (docs/01-architecture.md §11); verify the hero train before the pitch.
export const MOCK_TRAINS: Train[] = [
  {
    no: '11021',
    name: 'चालुक्य एक्सप्रेस',
    dep: '15:35',
    arr: '15:10',
    duration: '23घ 35मि',
    fromCode: 'DR',
    fromName: 'दादर',
    toCode: 'TPTY',
    toName: 'तिरुपति',
    classes: [
      { code: '3A', label: '3A (AC, 3 बर्थ)', fare: 2210, availability: CONFIRMED },
      { code: '2A', label: '2A (AC, 2 बर्थ)', fare: 3180, availability: RAC },
    ],
  },
  {
    no: '17221',
    name: 'एलटीटी–तिरुपति एक्सप्रेस',
    dep: '06:45',
    arr: '08:20',
    duration: '25घ 35मि',
    fromCode: 'LTT',
    fromName: 'लोकमान्य तिलक टर्मिनस',
    toCode: 'TPTY',
    toName: 'तिरुपति',
    classes: [
      { code: 'SL', label: 'Sleeper (पंखा)', fare: 785, availability: CONFIRMED },
      { code: '3A', label: '3A (AC, 3 बर्थ)', fare: 2040, availability: RAC },
    ],
  },
  {
    no: '12163',
    name: 'दादर–तिरुपति सुपरफ़ास्ट',
    dep: '20:10',
    arr: '18:45',
    duration: '22घ 35मि',
    fromCode: 'DR',
    fromName: 'दादर',
    toCode: 'TPTY',
    toName: 'तिरुपति',
    classes: [
      { code: '3A', label: '3A (AC, 3 बर्थ)', fare: 2395, availability: CONFIRMED },
      { code: '2A', label: '2A (AC, 2 बर्थ)', fare: 3420, availability: WAITLIST },
    ],
  },
  {
    no: '11042',
    name: 'सीएसएमटी–तिरुपति एक्सप्रेस',
    dep: '23:50',
    arr: '00:55',
    duration: '25घ 05मि',
    fromCode: 'CSMT',
    fromName: 'छत्रपति शिवाजी टर्मिनस',
    toCode: 'TPTY',
    toName: 'तिरुपति',
    classes: [
      { code: 'SL', label: 'Sleeper (पंखा)', fare: 740, availability: RAC },
      { code: '3A', label: '3A (AC, 3 बर्थ)', fare: 1950, availability: WAITLIST },
    ],
  },
];

export type TimeBucket = 'सुबह' | 'दोपहर' | 'शाम' | 'रात';
export const TIME_BUCKETS: TimeBucket[] = ['सुबह', 'दोपहर', 'शाम', 'रात'];

/** Departure "HH:MM" -> time-of-day bucket. Boundaries: 04-12 सुबह, 12-17 दोपहर, 17-21 शाम, else रात. */
export function timeBucket(hhmm: string): TimeBucket {
  const hour = Number(hhmm.slice(0, 2));
  if (hour >= 4 && hour < 12) return 'सुबह';
  if (hour >= 12 && hour < 17) return 'दोपहर';
  if (hour >= 17 && hour < 21) return 'शाम';
  return 'रात';
}

/** `null` filter = show everything. */
export function filterTrains(trains: Train[], bucket: TimeBucket | null): Train[] {
  if (!bucket) return trains;
  return trains.filter((t) => timeBucket(t.dep) === bucket);
}

export function cheapestFare(train: Train): number {
  return Math.min(...train.classes.map((c) => c.fare));
}
