'use client';

import { useState, type FormEvent } from 'react';
import { api } from '@/lib/client';
import { AuthCard } from '@/components/AuthCard';
import { Button, Field, Input, Notice } from '@/components/ui';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const r = await api<{ role: string }>('/api/auth/login', { body: { email, password } });
    if (!r.ok) {
      setBusy(false);
      return setError(r.data.error || 'Sign in failed.');
    }
    window.location.href = r.data.role === 'admin' ? '/admin' : '/timesheet';
  };

  return (
    <AuthCard title="Sign in" subtitle="Log your coaching sessions and download your monthly invoice.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email">
          <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password">
          <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error ? <Notice tone="error">{error}</Notice> : null}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
        <p className="text-xs text-slate-500 text-center">Forgotten your password? Ask the club admin to set a new one.</p>
      </form>
    </AuthCard>
  );
}
