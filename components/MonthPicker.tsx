'use client';

import { addMonths, monthLabel, thisMonth } from '@/lib/dates';

export function MonthPicker({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  const current = thisMonth();
  return (
    <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white h-10">
      <button onClick={() => onChange(addMonths(month, -1))} aria-label="Previous month" className="h-full px-3 text-slate-600 hover:bg-slate-50 rounded-l-lg">
        ‹
      </button>
      <span className="px-3 min-w-36 text-center text-sm font-semibold text-slate-900">{monthLabel(month)}</span>
      <button
        onClick={() => onChange(addMonths(month, 1))}
        disabled={month >= current}
        aria-label="Next month"
        className="h-full px-3 text-slate-600 hover:bg-slate-50 rounded-r-lg disabled:opacity-30 disabled:hover:bg-transparent"
      >
        ›
      </button>
    </div>
  );
}
