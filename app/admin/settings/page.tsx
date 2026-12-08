'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '@/components/AppShell';
import { Button, Card, Field, Input, Notice, PageHeader, Spinner, Textarea } from '@/components/ui';
import { api } from '@/lib/client';
import type { ClubSettings } from '@/lib/settings';

export default function Page() {
  return (
    <AppShell adminOnly>
      <Settings />
    </AppShell>
  );
}

function Settings() {
  const [form, setForm] = useState<(Omit<ClubSettings, 'addressLines' | 'paymentTermsDays' | 'defaultRate'> & { addressLines: string; paymentTermsDays: string; defaultRate: string }) | null>(null);
  const [msg, setMsg] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);

  const fill = (s: ClubSettings) => setForm({ ...s, addressLines: s.addressLines.join('\n'), paymentTermsDays: String(s.paymentTermsDays), defaultRate: String(s.defaultRate) });

  useEffect(() => {
    api<{ settings: ClubSettings }>('/api/settings').then(({ data }) => data.settings && fill(data.settings));
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    const r = await api<{ settings: ClubSettings }>('/api/settings', { method: 'PUT', body: { ...form, paymentTermsDays: Number(form.paymentTermsDays), defaultRate: Number(form.defaultRate) } });
    setBusy(false);
    if (!r.ok) return setMsg({ text: r.data.error || 'Couldn’t save.', tone: 'error' });
    fill(r.data.settings);
    setMsg({ text: 'Saved. Invoices use these details from now on.', tone: 'success' });
  };

  if (!form) return <Spinner />;
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <PageHeader title="Settings" subtitle="The club details printed on every invoice." />
      <Card className="p-5 max-w-2xl">
        <form onSubmit={save} className="space-y-4">
          <Field label="Club name">
            <Input value={form.clubName} onChange={set('clubName')} />
          </Field>
          <Field label="Club address" hint="Up to 4 lines.">
            <Textarea rows={3} value={form.addressLines} onChange={set('addressLines')} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Club email">
              <Input type="email" value={form.email} onChange={set('email')} />
            </Field>
            <Field label="Website">
              <Input value={form.website} onChange={set('website')} />
            </Field>
          </div>
          <Field label="Invoices addressed to" hint="The line under the club name in “Bill to”.">
            <Input value={form.billToLine} onChange={set('billToLine')} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Payment terms (days)">
              <Input type="number" min="0" max="90" value={form.paymentTermsDays} onChange={set('paymentTermsDays')} />
            </Field>
            <Field label="Default rate (£/h)" hint="Pre-filled for new coaches.">
              <Input type="number" min="0.01" step="0.01" value={form.defaultRate} onChange={set('defaultRate')} />
            </Field>
            <Field label="Invoice prefix">
              <Input value={form.invoicePrefix} onChange={set('invoicePrefix')} maxLength={8} />
            </Field>
          </div>
          {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save settings'}
          </Button>
        </form>
      </Card>
    </>
  );
}
