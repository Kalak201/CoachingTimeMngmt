'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '@/components/AppShell';
import { Button, Card, Field, Input, Notice, PageHeader, Spinner, Textarea } from '@/components/ui';
import { api } from '@/lib/client';
import type { Coach } from '@/lib/data';
import { money } from '@/lib/pay';

export default function Page() {
  return (
    <AppShell>
      <Details />
    </AppShell>
  );
}

function Details() {
  const [me, setMe] = useState<Coach | null>(null);
  const [form, setForm] = useState({ utrNumber: '', address: '', bankName: '', bankAccountName: '', bankSortCode: '', bankAccountNumber: '' });
  const [msg, setMsg] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  useEffect(() => {
    api<{ me: Coach }>('/api/me').then(({ data }) => {
      if (!data.me) return;
      setMe(data.me);
      const m = data.me;
      setForm({ utrNumber: m.utrNumber, address: m.address, bankName: m.bankName, bankAccountName: m.bankAccountName, bankSortCode: m.bankSortCode, bankAccountNumber: m.bankAccountNumber });
    });
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await api<{ me: Coach }>('/api/me', { method: 'PUT', body: form });
    setBusy(false);
    if (!r.ok) return setMsg({ text: r.data.error || 'Couldn’t save.', tone: 'error' });
    const m = r.data.me;
    setForm({ utrNumber: m.utrNumber, address: m.address, bankName: m.bankName, bankAccountName: m.bankAccountName, bankSortCode: m.bankSortCode, bankAccountNumber: m.bankAccountNumber });
    setMsg({ text: 'Saved. Your invoices now use these details.', tone: 'success' });
  };

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    const r = await api('/api/me', { method: 'PUT', body: pw });
    if (!r.ok) return setPwMsg({ text: r.data.error || 'Couldn’t change it.', tone: 'error' });
    setPw({ currentPassword: '', newPassword: '' });
    setPwMsg({ text: 'Password changed. Other devices have been signed out.', tone: 'success' });
  };

  if (!me) return <Spinner />;
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <PageHeader title="My details" subtitle="What appears on your invoices." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-5">
            <h2 className="text-sm font-bold text-slate-900 mb-4">Invoice details</h2>
            <form onSubmit={save} className="space-y-4">
              <Field label="Your address (optional)" hint="Shown under your name on the invoice. Up to 4 lines.">
                <Textarea rows={3} value={form.address} onChange={set('address')} autoComplete="street-address" />
              </Field>
              <Field label="UTR (optional)" hint="Your 10-digit Unique Taxpayer Reference. Leave empty if you don’t have one.">
                <Input value={form.utrNumber} onChange={set('utrNumber')} inputMode="numeric" placeholder="12345 67890" />
              </Field>
              <div className="pt-2 border-t border-slate-100" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name on the account">
                  <Input value={form.bankAccountName} onChange={set('bankAccountName')} />
                </Field>
                <Field label="Bank">
                  <Input value={form.bankName} onChange={set('bankName')} placeholder="e.g. Monzo" />
                </Field>
                <Field label="Sort code">
                  <Input value={form.bankSortCode} onChange={set('bankSortCode')} inputMode="numeric" placeholder="20-04-15" />
                </Field>
                <Field label="Account number">
                  <Input value={form.bankAccountNumber} onChange={set('bankAccountNumber')} inputMode="numeric" placeholder="8 digits" />
                </Field>
              </div>
              {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
              <Button type="submit" disabled={busy}>
                {busy ? 'Saving…' : 'Save details'}
              </Button>
            </form>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="text-sm font-bold text-slate-900 mb-3">Account</h2>
            <dl className="text-sm space-y-2">
              <div>
                <dt className="text-slate-500 text-xs">Name</dt>
                <dd className="font-medium text-slate-900">{me.name}</dd>
              </div>
              <div>
                <dt className="text-slate-500 text-xs">Email</dt>
                <dd className="font-medium text-slate-900 break-all">{me.email}</dd>
              </div>
              <div>
                <dt className="text-slate-500 text-xs">Role on invoices</dt>
                <dd className="font-medium text-slate-900">{me.jobTitle}</dd>
              </div>
              <div>
                <dt className="text-slate-500 text-xs">Hourly rate</dt>
                <dd className="font-medium text-slate-900">{money(me.hourlyRate)}</dd>
              </div>
            </dl>
            <p className="text-xs text-slate-500 mt-3">Name, email and rate are set by the club admin.</p>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-bold text-slate-900 mb-4">Change password</h2>
            <form onSubmit={changePassword} className="space-y-3">
              <Field label="Current password">
                <Input type="password" autoComplete="current-password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
              </Field>
              <Field label="New password" hint="At least 8 characters.">
                <Input type="password" autoComplete="new-password" required minLength={8} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
              </Field>
              {pwMsg ? <Notice tone={pwMsg.tone}>{pwMsg.text}</Notice> : null}
              <Button type="submit" variant="secondary">
                Change password
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
