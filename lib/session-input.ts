import { toMinutes } from './pay';
import { cleanVenueCode } from './venue-code';

export interface SessionInput {
  name: string;
  groupName: string;
  venue: string;
  /** "" = automatic */
  venueCode: string;
  weekdays: number[];
  startMin: number;
  endMin: number;
}

const clean = (v: unknown, max: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export function checkSessionInput(raw: any): { ok: true; input: SessionInput } | { ok: false; message: string } {
  const name = clean(raw?.name, 80);
  if (!name) return { ok: false, message: 'Give the session a name, e.g. “U12 Saturday”.' };
  const venue = clean(raw?.venue, 80);
  if (!venue) return { ok: false, message: 'Enter the venue.' };
  const weekdays = Array.isArray(raw?.weekdays)
    ? [...new Set(raw.weekdays.map(Number).filter((d: number) => Number.isInteger(d) && d >= 0 && d <= 6))].sort() as number[]
    : [];
  if (!weekdays.length) return { ok: false, message: 'Pick the day(s) the session runs.' };
  const startMin = toMinutes(raw?.start);
  const endMin = toMinutes(raw?.end);
  if (startMin === null || endMin === null) return { ok: false, message: 'Enter start and end times, e.g. 09:00 and 11:00.' };
  if (endMin <= startMin) return { ok: false, message: 'The end time must be after the start time.' };
  // Optional: empty means the code is worked out from the venue name.
  const typedCode = String(raw?.venueCode ?? '').trim();
  const venueCode = cleanVenueCode(typedCode);
  if (typedCode && !venueCode) return { ok: false, message: 'Venue code: 2 to 5 letters or numbers, e.g. KLC. Leave it empty to use the automatic one.' };
  return { ok: true, input: { name, groupName: clean(raw?.groupName, 80), venue, venueCode, weekdays, startMin, endMin } };
}
