'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppShell, useMe } from '@/components/AppShell';
import { Badge, Button, Card, Field, Input, Modal, Notice, PageHeader, Select, Spinner } from '@/components/ui';
import { api } from '@/lib/client';
import type { Coach } from '@/lib/data';
import { money } from '@/lib/pay';

export default function Page() {
  return (
    <AppShell adminOnly>
      <Coaches />
    </AppShell>
  );
}

const blank = { name: '', email: '', role: 'coach', hourlyRate: '', jobTitle: 'Basketball Coach', password: '', active: true };

function Coaches() {
  const me = useMe();
  const [coaches, setCoaches] = useState<Coach[] | null>(null);
  const [editing, setEditing] = useState<Coach | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [defaultRate, setDefaultRate] = useState(20);

  const load = useCallback(() => api<{ coaches: Coach[] }>('/api/coaches').then(({ data }) => setCoaches(data.coaches || [])), []);
  useEffect(() => {
    load();
    api<{ settings: { defaultRate: number } }>('/api/settings').then(({ data }) => data.settings && setDefaultRate(data.settings.defaultRate));
  }, [load]);

  const startAdd = () => {
    setEditing(null);
    setForm({ ...blank, hourlyRate: String(defaultRate) });
    setError('');
    setOpen(true);
  };
  const startEdit = (c: Coach) => {
    setEditing(c);
    setForm({ name: c.name, email: c.email, role: c.role, hourlyRate: String(c.hourlyRate), jobTitle: c.jobTitle, password: '', active: c.active });
    setError('');
    setOpen(true);
  };

  const save = async () => {
    setBusy(true);
    setError('');
    const payload = { ...form, hourlyRate: Number(form.hourlyRate) };
    const r = editing ? await api(`/api/coaches/${editing.id}`, { method: 'PATCH', body: payload }) : await api('/api/coaches', { body: payload });
    setBusy(false);
    if (!r.ok) return setError(r.data.error || 'Couldn’t save.');
    setOpen(false);
    setToast(editing ? `${form.name} updated.` : `${form.name} added. Give them their email and starting password to sign in.`);
    load();
  };

  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <PageHeader title="Coaches" subtitle="Who can sign in, their rate and their role." actions={<Button onClick={startAdd}>+ Add coach</Button>} />
      {toast ? (
        <div className="mb-4">
          <Notice tone="success">{toast}</Notice>
        </div>
      ) : null}
      <Card>
        {!coaches ? (
          <Spinner />
        ) : (
          <ul className="divide-y divide-slate-100">
            {coaches.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
                <div className="flex-1 min-w-52">
                  <div className="flex items-center gap-2">
                    <span className={c.active ? 'font-semibold text-slate-900' : 'font-semibold text-slate-400'}>{c.name}</span>
                    {c.role === 'admin' ? <Badge tone="brand">Admin</Badge> : null}
                    {!c.active ? <Badge>Inactive</Badge> : null}
                    {c.id === me.id ? <Badge tone="green">You</Badge> : null}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {c.email} · {c.jobTitle}
                  </div>
                </div>
                <div className="text-sm text-slate-700 tabular-nums">{money(c.hourlyRate)}/h</div>
                <div className="text-xs text-slate-500 w-32">{c.bankAccountNumber ? 'Bank details added' : 'No bank details yet'}</div>
                <Button variant="secondary" className="h-8 px-3" onClick={() => startEdit(c)}>
                  Edit
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add a coach'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={busy}>
              {busy ? 'Saving…' : editing ? 'Save changes' : 'Add coach'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Name">
            <Input value={form.name} onChange={set('name')} autoComplete="off" />
          </Field>
          <Field label="Email" hint="They sign in with this.">
            <Input type="email" value={form.email} onChange={set('email')} autoComplete="off" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Hourly rate (£)">
              <Input type="number" min="0.01" step="0.01" value={form.hourlyRate} onChange={set('hourlyRate')} />
            </Field>
            <Field label="Access">
              <Select value={form.role} onChange={set('role')}>
                <option value="coach">Coach</option>
                <option value="admin">Admin (also coaches)</option>
              </Select>
            </Field>
          </div>
          <Field label="Role shown on invoices">
            <Input value={form.jobTitle} onChange={set('jobTitle')} />
          </Field>
          <Field
            label={editing ? 'Set a new password (optional)' : 'Starting password'}
            hint={editing ? 'Leave empty to keep their password. Setting one signs them out everywhere.' : 'At least 8 characters. They can change it in My details.'}
          >
            <Input type="text" value={form.password} onChange={set('password')} autoComplete="new-password" />
          </Field>
          {editing ? (
            <label className="flex items-center gap-2.5 text-sm text-slate-800">
              <input type="checkbox" className="h-4 w-4 accent-brand" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
              Active (can sign in and log sessions)
            </label>
          ) : null}
          {editing ? <p className="text-xs text-slate-500">A new rate applies to sessions logged from now on; lines already logged keep their rate.</p> : null}
          {error ? <Notice tone="error">{error}</Notice> : null}
        </div>
      </Modal>
    </>
  );
}
