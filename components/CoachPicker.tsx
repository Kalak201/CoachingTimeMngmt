'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { Select } from './ui';

/** Admin only: whose timesheet / invoices to look at. */
export function CoachPicker({ value, onChange, meId }: { value: string; onChange: (id: string) => void; meId: string }) {
  const [coaches, setCoaches] = useState<{ id: string; name: string; active: boolean }[]>([]);
  useEffect(() => {
    api<{ coaches: { id: string; name: string; active: boolean }[] }>('/api/coaches').then(({ data }) => setCoaches(data.coaches || []));
  }, []);
  return (
    <Select aria-label="Coach" value={value} onChange={(e) => onChange(e.target.value)} className="w-auto min-w-48">
      {coaches.map((c) => (
        <option key={c.id} value={c.id}>
          {c.id === meId ? `${c.name} (me)` : c.name}
          {c.active ? '' : ' – inactive'}
        </option>
      ))}
    </Select>
  );
}
