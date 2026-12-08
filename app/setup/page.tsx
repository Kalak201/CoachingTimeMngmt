'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { api } from '@/lib/client';
import { AuthCard } from '@/components/AuthCard';
import { Button, Field, Input, Notice, Spinner } from '@/components/ui';

export default function SetupPage() {
  const [ready, setReady] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ needsSetup: boolean }>('/api/auth/me').then(({ data }) => {
      if (!data.needsSetup) window.location.replace('/login');
      else setReady(true);
    });
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const r = await api('/api/setup', { body: form });
    if (!r.ok) {
      setBusy(false);
      return setError(r.data.error || 'Setup failed.');
    }
    window.location.href = '/admin';
  };

  if (!ready) return <Spinner />;
  return (
    <AuthCard title="Set up the club admin" subtitle="First time here: create the admin account. You can add coaches straight after.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Your name">
          <Input required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Email">
          <Input type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          <Input type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        {error ? <Notice tone="error">{error}</Notice> : null}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Creating…' : 'Create admin account'}
        </Button>
      </form>
    </AuthCard>
  );
}
