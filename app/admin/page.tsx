'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { MonthPicker } from '@/components/MonthPicker';
import { Badge, Card, Empty, LinkButton, Notice, PageHeader, Spinner, Stat } from '@/components/ui';
import { api } from '@/lib/client';
import { monthLabel, thisMonth } from '@/lib/dates';
import { money } from '@/lib/pay';

interface Total {
  coachId: string;
  name: string;
  role: string;
  active: boolean;
  hourlyRate: number;
  sessions: number;
  hours: number;
  amount: number;
  invoiceNumber: string;
}

export default function Page() {
  return (
    <AppShell adminOnly>
      <Overview />
    </AppShell>
  );
}

function Overview() {
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState<{ totals: Total[]; grand: { sessions: number; hours: number; amount: number } } | null>(null);
  const [error, setError] = useState('');
  const [sessionCount, setSessionCount] = useState<number | null>(null);

  useEffect(() => {
    setData(null);
    setError('');
    api<{ totals: Total[]; grand: { sessions: number; hours: number; amount: number } }>(`/api/report?month=${month}`).then((r) =>
      r.ok ? setData(r.data) : setError(r.data.error || 'Couldn’t load the month.'),
    );
  }, [month]);

  useEffect(() => {
    api<{ sessions: unknown[] }>('/api/sessions').then(({ data }) => setSessionCount(data.sessions?.length ?? 0));
  }, []);

  return (
    <>
      <PageHeader
        title="Overview"
        subtitle="Every coach’s hours and pay for the month, with their invoices."
        actions={
          <>
            <MonthPicker month={month} onChange={setMonth} />
            <LinkButton href={`/api/report?month=${month}&format=csv`} variant="primary" download>
              Download all (CSV)
            </LinkButton>
          </>
        }
      />

      {sessionCount === 0 ? (
        <div className="mb-4">
          <Notice tone="warn">
            No sessions set up yet. Coaches can only log time against a session.{' '}
            <a href="/admin/sessions" className="font-semibold underline">
              Add the club’s sessions
            </a>
            .
          </Notice>
        </div>
      ) : null}

      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-6">
        <Stat label="Sessions logged" value={data ? data.grand.sessions : '–'} sub={monthLabel(month)} />
        <Stat label="Paid hours" value={data ? data.grand.hours.toFixed(2) : '–'} />
        <Stat label="Total to pay" value={data ? money(data.grand.amount) : '–'} />
      </div>

      {error ? <Notice tone="error">{error}</Notice> : null}
      <Card>
        {!data ? (
          <Spinner />
        ) : !data.totals.length ? (
          <Empty title="No coaches yet">
            <a className="font-semibold text-brand underline" href="/admin/coaches">
              Add a coach
            </a>
          </Empty>
        ) : (
          <>
          {/* Phone: one card per coach */}
          <ul className="sm:hidden divide-y divide-slate-100">
            {data.totals.map((t) => {
              const q = `month=${month}&coachId=${t.coachId}`;
              return (
                <li key={t.coachId} className="px-4 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-semibold text-slate-900">
                      {t.name} {t.role === 'admin' ? <Badge tone="brand">Admin</Badge> : null} {!t.active ? <Badge>Inactive</Badge> : null}
                    </span>
                    <span className="font-bold tabular-nums text-slate-900">{money(t.amount)}</span>
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {t.sessions} session{t.sessions === 1 ? '' : 's'} · {t.hours.toFixed(2)} h at {money(t.hourlyRate)}/h
                  </div>
                  {t.sessions ? (
                    <div className="flex gap-2 mt-2.5">
                      <LinkButton href={`/api/invoice?${q}`} newTab className="flex-1">
                        View
                      </LinkButton>
                      <LinkButton href={`/api/invoice?${q}&download=1`} download className="flex-1">
                        PDF
                      </LinkButton>
                      <LinkButton href={`/api/invoice?${q}&format=csv`} download className="flex-1">
                        CSV
                      </LinkButton>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500 border-b border-slate-200">
                  <th className="px-5 py-3">Coach</th>
                  <th className="px-3 py-3">Invoice no.</th>
                  <th className="px-3 py-3 text-right">Rate</th>
                  <th className="px-3 py-3 text-right">Sessions</th>
                  <th className="px-3 py-3 text-right">Hours</th>
                  <th className="px-3 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.totals.map((t) => {
                  const q = `month=${month}&coachId=${t.coachId}`;
                  return (
                    <tr key={t.coachId}>
                      <td className="px-5 py-3">
                        <div className="font-semibold text-slate-900">{t.name}</div>
                        <div className="text-xs text-slate-500 flex gap-1.5 mt-0.5">
                          {t.role === 'admin' ? <Badge tone="brand">Admin</Badge> : null}
                          {!t.active ? <Badge>Inactive</Badge> : null}
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">{t.sessions ? t.invoiceNumber : '–'}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-slate-700">{money(t.hourlyRate)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{t.sessions}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{t.hours.toFixed(2)}</td>
                      <td className="px-3 py-3 text-right tabular-nums font-semibold text-slate-900">{money(t.amount)}</td>
                      <td className="px-5 py-2.5">
                        {t.sessions ? (
                          <div className="flex justify-end gap-2">
                            <LinkButton href={`/api/invoice?${q}`} newTab>
                              View
                            </LinkButton>
                            <LinkButton href={`/api/invoice?${q}&download=1`} download>
                              PDF
                            </LinkButton>
                            <LinkButton href={`/api/invoice?${q}&format=csv`} download>
                              CSV
                            </LinkButton>
                          </div>
                        ) : (
                          <div className="text-right text-xs text-slate-400">Nothing logged</div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Card>
    </>
  );
}
