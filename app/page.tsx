'use client';

import { useEffect } from 'react';
import { api } from '@/lib/client';
import { Spinner } from '@/components/ui';

export default function Home() {
  useEffect(() => {
    api<{ user: { role: string } | null; needsSetup: boolean }>('/api/auth/me').then(({ data }) => {
      window.location.replace(data.needsSetup ? '/setup' : data.user ? (data.user.role === 'admin' ? '/admin' : '/timesheet') : '/login');
    });
  }, []);
  return <Spinner />;
}
