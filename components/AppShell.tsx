'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/client';
import { cx, Spinner } from './ui';

export interface Me {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'coach';
}

const MeContext = createContext<Me | null>(null);
export const useMe = () => useContext(MeContext)!;

const COACH_NAV = [
  { href: '/timesheet', label: 'Timesheet' },
  { href: '/invoices', label: 'Invoices' },
  { href: '/details', label: 'My details' },
];
const ADMIN_NAV = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/coaches', label: 'Coaches' },
  { href: '/admin/sessions', label: 'Sessions' },
  { href: '/admin/settings', label: 'Settings' },
];

/** Signed-in frame: checks the session, then shows the navigation and the page. */
export function AppShell({ children, adminOnly }: { children: ReactNode; adminOnly?: boolean }) {
  const [me, setMe] = useState<Me | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    api<{ user: Me | null; needsSetup: boolean }>('/api/auth/me').then(({ data }) => {
      if (data.needsSetup) return void (window.location.href = '/setup');
      if (!data.user) return void (window.location.href = '/login');
      if (adminOnly && data.user.role !== 'admin') return void (window.location.href = '/timesheet');
      setMe(data.user);
    });
  }, [adminOnly]);

  // Phone: the link row scrolls sideways; bring the current page's link into view.
  useEffect(() => {
    if (me) document.querySelector('nav[aria-label="Main"] [aria-current="page"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [me, pathname]);

  const signOut = async () => {
    await api('/api/auth/logout', { body: {} });
    window.location.href = '/login';
  };

  const nav = me?.role === 'admin' ? [...COACH_NAV, ...ADMIN_NAV] : COACH_NAV;
  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <div className="min-h-full flex flex-col">
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-wrap items-center gap-x-4 md:h-14">
          <Link href="/timesheet" className="flex items-center gap-2.5 shrink-0 h-14 md:h-auto">
            <span className="h-8 w-8 rounded-lg bg-brand text-white grid place-items-center text-xs font-black">LK</span>
            <span className="text-sm font-bold text-slate-900 leading-tight">
              Timesheets
              <span className="block text-[11px] font-medium text-slate-500">London Knights BC</span>
            </span>
          </Link>
          {/* Phone: the links get their own scrollable row under the logo. */}
          <nav aria-label="Main" className="order-last md:order-none basis-full md:basis-auto md:flex-1 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0 pb-2 md:pb-0">
            <ul className="flex items-center gap-1 whitespace-nowrap">
              {me &&
                nav.map((n, i) => (
                  <li key={n.href} className="flex items-center">
                    {me.role === 'admin' && i === COACH_NAV.length ? <span className="mx-2 h-5 w-px bg-slate-200" aria-hidden /> : null}
                    <Link
                      href={n.href}
                      aria-current={isActive(n.href) ? 'page' : undefined}
                      className={cx(
                        'px-3 py-1.5 rounded-lg text-sm font-medium transition',
                        isActive(n.href) ? 'bg-brand/10 text-brand' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100',
                      )}
                    >
                      {n.label}
                    </Link>
                  </li>
                ))}
            </ul>
          </nav>
          {me ? (
            <div className="flex items-center gap-3 shrink-0 ml-auto md:ml-0">
              <span className="hidden md:block text-right text-xs leading-tight">
                <span className="block font-semibold text-slate-800">{me.name}</span>
                <span className="block text-slate-500">{me.role === 'admin' ? 'Admin' : 'Coach'}</span>
              </span>
              <button onClick={signOut} className="text-sm font-medium text-slate-600 hover:text-slate-900 px-2 py-1.5 rounded-lg hover:bg-slate-100">
                Sign out
              </button>
            </div>
          ) : null}
        </div>
      </header>
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-8">
        {me ? <MeContext value={me}>{children}</MeContext> : <Spinner />}
      </main>
    </div>
  );
}
