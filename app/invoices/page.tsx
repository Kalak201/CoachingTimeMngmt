'use client';

import { useEffect, useState } from 'react';
import { AppShell, useMe } from '@/components/AppShell';
import { CoachPicker } from '@/components/CoachPicker';
import { Badge, Card, LinkButton, Notice, PageHeader, Spinner } from '@/components/ui';
import { api } from '@/lib/client';
import { monthLabel, thisMonth } from '@/lib/dates';
import { money } from '@/lib/pay';

interface MonthRow {
  month: string;
  sessions: number;
  hours: number;
  amount: number;
  invoiceNumber: string;
}

export default function Page() {
  return (
    <AppShell>
      <Invoices />
    </AppShell>
  );
}

function Invoices() {
  const me = useMe();
  const [coachId, setCoachId] = useState(me.id);
  const [months, setMonths] = useState<MonthRow[] | null>(null);
  const [error, setError] = useState('');
  const [missingBank, setMissingBank] = useState(false);

  useEffect(() => {
    setMonths(null);
    api<{ months: MonthRow[] }>(`/api/summary?coachId=${coachId}`).then((r) => {
      if (!r.ok) return setError(r.data.error || 'Couldn’t load invoices.');
      setMonths(r.data.months);
    });
  }, [coachId]);

  useEffect(() => {
    if (coachId !== me.id) return setMissingBank(false);
    api<{ me: { bankAccountNumber: string; bankSortCode: string } }>('/api/me').then(({ data }) =>
      setMissingBank(!data.me?.bankAccountNumber || !data.me?.bankSortCode),
    );
  }, [coachId, me.id]);

  const current = thisMonth();
  const q = (m: string) => `month=${m}&coachId=${coachId}`;

  return (
    <>
      <PageHeader
        title={coachId === me.id ? 'My invoices' : 'Invoices'}
        subtitle="One invoice per month, built from the timesheet. Download it as a PDF to send, or as a CSV."
        actions={me.role === 'admin' ? <CoachPicker value={coachId} onChange={setCoachId} meId={me.id} /> : null}
      />
      {missingBank ? (
        <div className="mb-4">
          <Notice tone="warn">
            Your bank details aren’t on your invoices yet. Add them in{' '}
            <a href="/details" className="font-semibold underline">
              My details
            </a>
            .
          </Notice>
        </div>
      ) : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Card>
        {!months ? (
          <Spinner />
        ) : (
          <>
          {/* Phone: one card per month */}
          <ul className="sm:hidden divide-y divide-slate-100">
            {months.map((m) => (
              <li key={m.month} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className={m.sessions ? 'font-semibold text-slate-900' : 'font-semibold text-slate-400'}>
                    {monthLabel(m.month)} {m.month === current ? <Badge tone="brand">This month</Badge> : null}
                  </span>
                  <span className={m.sessions ? 'font-bold tabular-nums text-slate-900' : 'text-sm text-slate-400'}>{m.sessions ? money(m.amount) : 'No sessions'}</span>
                </div>
                {m.sessions ? (
                  <>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {m.sessions} session{m.sessions === 1 ? '' : 's'} · {m.hours.toFixed(2)} h · <span className="font-mono">{m.invoiceNumber}</span>
                    </div>
                    <div className="flex gap-2 mt-2.5">
                      <LinkButton href={`/api/invoice?${q(m.month)}`} newTab className="flex-1">
                        View
                      </LinkButton>
                      <LinkButton href={`/api/invoice?${q(m.month)}&download=1`} variant="primary" download className="flex-1">
                        PDF
                      </LinkButton>
                      <LinkButton href={`/api/invoice?${q(m.month)}&format=csv`} download className="flex-1">
                        CSV
                      </LinkButton>
                    </div>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500 border-b border-slate-200">
                  <th className="px-5 py-3">Month</th>
                  <th className="px-3 py-3">Invoice no.</th>
                  <th className="px-3 py-3 text-right">Sessions</th>
                  <th className="px-3 py-3 text-right">Hours</th>
                  <th className="px-3 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Download</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {months.map((m) => (
                  <tr key={m.month} className={m.sessions ? '' : 'text-slate-400'}>
                    <td className="px-5 py-3 font-semibold text-slate-900 whitespace-nowrap">
                      {monthLabel(m.month)} {m.month === current ? <Badge tone="brand">This month</Badge> : null}
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">{m.sessions ? m.invoiceNumber : '–'}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{m.sessions}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{m.hours.toFixed(2)}</td>
                    <td className="px-3 py-3 text-right tabular-nums font-semibold text-slate-900">{m.sessions ? money(m.amount) : '–'}</td>
                    <td className="px-5 py-2.5">
                      {m.sessions ? (
                        <div className="flex justify-end gap-2">
                          <LinkButton href={`/api/invoice?${q(m.month)}`} newTab>
                            View
                          </LinkButton>
                          <LinkButton href={`/api/invoice?${q(m.month)}&download=1`} variant="primary" download>
                            PDF
                          </LinkButton>
                          <LinkButton href={`/api/invoice?${q(m.month)}&format=csv`} download>
                            CSV
                          </LinkButton>
                        </div>
                      ) : (
                        <div className="text-right text-xs">No sessions</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Card>
    </>
  );
}
