// Dates and names as the reader expects them: Devanagari words, Latin digits.
// Digits stay Latin because that is how they are printed on the ticket and
// said at the counter; the words around them are the user's own.
const MONTHS = ['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'];
const WEEKDAYS = ['रविवार','सोमवार','मंगलवार','बुधवार','गुरुवार','शुक्रवार','शनिवार'];

export function niceDate(iso: string, withDay = true): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  const base = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return withDay ? `${base}, ${WEEKDAYS[d.getDay()]}` : base;
}

/** The train as the user reads it: Devanagari name when we have one. */
export const trainLabel = (t: { train_no: string; name: string; local?: string | null }) =>
  `${t.train_no} · ${t.local || t.name}`;

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** "दादर → तिरुपति", with the codes if we have no names for them. */
export const routeLabel = (t: {
  from_code: string;
  to_code: string;
  from_local?: string;
  to_local?: string;
}) => `${t.from_local || t.from_code} → ${t.to_local || t.to_code}`;

/** "23h 35m" is not a thing you say. "23 घंटे 35 मिनट" is. */
export function niceDuration(d: string): string {
  const m = /^(\d+)h\s*(\d+)m$/.exec(d.trim());
  if (!m) return d;
  const [, h, min] = m;
  const hours = Number(h) ? `${Number(h)} घंटे` : '';
  const mins = Number(min) ? `${Number(min)} मिनट` : '';
  return [hours, mins].filter(Boolean).join(' ') || d;
}

const ID_TYPES: Record<string, string> = {
  Aadhaar: 'आधार',
  'Voter ID': 'वोटर आईडी',
  PAN: 'पैन',
  Passport: 'पासपोर्ट',
  'Driving Licence': 'ड्राइविंग लाइसेंस',
};
export const idType = (t: string) => ID_TYPES[t] ?? t;
