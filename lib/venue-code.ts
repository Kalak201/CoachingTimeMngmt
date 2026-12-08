/**
 * Short venue codes for the invoice's narrow venue column, e.g.
 * "Kensington Leisure Centre" → KLC, "St Charles Catholic Sixth Form College" → SCCS.
 * The admin can set a session's code by hand; otherwise it is worked out from the name.
 */

const SKIP = new Set(['the', 'of', 'and', 'at', 'for', 'in', 'on', '&', '-', '–']);

/** Tidies a code typed by the admin: letters and digits, upper case, up to 5. "" if not valid. */
export function cleanVenueCode(raw: unknown): string {
  const c = String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return c.length >= 2 && c.length <= 5 ? c : '';
}

/** The automatic code for a venue name: 3–4 letters. */
export function venueCode(name: string): string {
  const text = String(name || '').trim();
  // A code already in the name, e.g. "Kensington Leisure Centre (KLC)".
  const bracket = text.match(/\(([A-Za-z0-9]{2,5})\)/);
  if (bracket) return bracket[1].toUpperCase();

  const words = text
    .replace(/\([^)]*\)/g, ' ')
    .split(/[\s/,.]+/)
    .map((w) => w.replace(/[^A-Za-z0-9]/g, ''))
    .filter((w) => w && !SKIP.has(w.toLowerCase()));
  if (!words.length) return '';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  let code = words.map((w) => w[0]).join('').slice(0, 4).toUpperCase();
  // Two words give only two letters: add the next letter of the first word ("Moberly Centre" → MOC).
  if (code.length < 3) code = (words[0].slice(0, 2) + words.slice(1).map((w) => w[0]).join('')).slice(0, 3).toUpperCase();
  return code;
}

/** The code to print: the admin's own if set, else the automatic one. */
export function codeFor(venue: string, own?: string | null): string {
  return cleanVenueCode(own) || venueCode(venue);
}
