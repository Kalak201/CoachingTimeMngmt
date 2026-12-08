import type { ReactNode } from 'react';

export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex-1 grid place-items-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 mb-6">
          <span className="h-11 w-11 rounded-xl bg-brand text-white grid place-items-center text-sm font-black">LK</span>
          <div>
            <div className="text-base font-bold text-slate-900">London Knights BC</div>
            <div className="text-sm text-slate-500">Timesheets &amp; invoices</div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6">
          <h1 className="text-xl font-bold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-600 mt-1 mb-5">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
