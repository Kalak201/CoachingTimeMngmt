/** The club details printed on invoices. Edited by the admin in Settings. */
export interface ClubSettings {
  clubName: string;
  addressLines: string[];
  email: string;
  website: string;
  billToLine: string;
  paymentTermsDays: number;
  defaultRate: number;
  invoicePrefix: string;
}

export const DEFAULT_SETTINGS: ClubSettings = {
  clubName: 'London Knights Basketball Club',
  addressLines: ['London, United Kingdom'],
  email: 'info@londonknights.org',
  website: 'www.londonknights.org',
  billToLine: 'Accounts Payable & Club Treasurer',
  paymentTermsDays: 14,
  defaultRate: 20,
  invoicePrefix: 'LK',
};

const clean = (v: unknown, max: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export function normaliseSettings(raw: any): { ok: true; settings: ClubSettings } | { ok: false; message: string } {
  const clubName = clean(raw?.clubName, 100);
  if (!clubName) return { ok: false, message: 'Enter the club name.' };
  const lines = Array.isArray(raw?.addressLines) ? raw.addressLines : String(raw?.addressLines ?? '').split('\n');
  const addressLines = lines.map((l: unknown) => clean(l, 80)).filter(Boolean).slice(0, 4);
  const terms = Number(raw?.paymentTermsDays);
  if (!Number.isInteger(terms) || terms < 0 || terms > 90) return { ok: false, message: 'Payment terms: 0 to 90 days.' };
  const rate = Number(raw?.defaultRate);
  if (!(rate > 0 && rate <= 500)) return { ok: false, message: 'Default rate: between £0.01 and £500 an hour.' };
  const prefix = clean(raw?.invoicePrefix, 8).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!prefix) return { ok: false, message: 'Invoice prefix: letters or numbers, e.g. LK.' };
  return {
    ok: true,
    settings: {
      clubName,
      addressLines,
      email: clean(raw?.email, 100),
      website: clean(raw?.website, 100),
      billToLine: clean(raw?.billToLine, 100),
      paymentTermsDays: terms,
      defaultRate: Math.round(rate * 100) / 100,
      invoicePrefix: prefix,
    },
  };
}
