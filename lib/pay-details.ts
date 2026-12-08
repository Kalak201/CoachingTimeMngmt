/**
 * A coach's invoice details: UTR is optional (left empty, it isn't shown on the
 * invoice); bank details are for the transfer.
 */
export interface PayDetails {
  utrNumber: string;
  bankName: string;
  bankAccountName: string;
  bankSortCode: string;
  bankAccountNumber: string;
  address: string;
}

export const EMPTY_PAY_DETAILS: PayDetails = {
  utrNumber: '',
  bankName: '',
  bankAccountName: '',
  bankSortCode: '',
  bankAccountNumber: '',
  address: '',
};

const clean = (v: unknown, max = 80) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Checks and tidies what the coach typed. Every field may be empty. */
export function normalisePayDetails(
  raw: Partial<Record<keyof PayDetails, unknown>>,
): { ok: true; details: PayDetails } | { ok: false; message: string } {
  const utrDigits = clean(raw.utrNumber).replace(/[\s-]/g, '');
  if (utrDigits && !/^\d{10}$/.test(utrDigits)) return { ok: false, message: 'A UTR is 10 digits. Leave it empty if you don’t have one.' };
  const sort = clean(raw.bankSortCode).replace(/[\s-]/g, '');
  if (sort && !/^\d{6}$/.test(sort)) return { ok: false, message: 'Sort code: 6 digits, e.g. 20-04-15.' };
  const acc = clean(raw.bankAccountNumber).replace(/\s/g, '');
  if (acc && !/^\d{8}$/.test(acc)) return { ok: false, message: 'Account number: 8 digits.' };
  const address = String(raw.address ?? '')
    .split('\n')
    .map((l) => clean(l, 80))
    .filter(Boolean)
    .slice(0, 4)
    .join('\n');
  return {
    ok: true,
    details: {
      utrNumber: utrDigits ? `${utrDigits.slice(0, 5)} ${utrDigits.slice(5)}` : '',
      bankName: clean(raw.bankName),
      bankAccountName: clean(raw.bankAccountName),
      bankSortCode: sort ? `${sort.slice(0, 2)}-${sort.slice(2, 4)}-${sort.slice(4)}` : '',
      bankAccountNumber: acc,
      address,
    },
  };
}
