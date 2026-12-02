'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { roleLabel } from '@/lib/format';
import { useSession } from '@/lib/session';
import { canReview, type Role } from '@/lib/types';

const NAV: { href: string; label: string; allow: (role: Role) => boolean }[] = [
  { href: '/', label: 'Overview', allow: () => true },
  { href: '/organization', label: 'Organization', allow: canReview },
  { href: '/employees', label: 'Employees', allow: canReview },
  { href: '/attendance', label: 'Attendance', allow: () => true },
  { href: '/leave', label: 'Leave', allow: () => true },
  { href: '/payroll', label: 'Payroll', allow: canReview },
  { href: '/access', label: 'Access', allow: (role) => role === 'admin' },
];

export function WorkspaceGate({ children }: { children: ReactNode }) {
  const { session, ready, signOut } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (ready && !session) router.replace('/login');
  }, [ready, session, router]);

  if (!ready || !session) {
    return <p className="boot">Checking your session</p>;
  }

  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <div className="shell">
        <aside className="side">
          <Link href="/" className="brand">
            <span className="mark">AP</span>
            <span className="brand-name">Attendance + Payroll</span>
          </Link>
          <nav aria-label="Primary">
            {NAV.filter((item) => item.allow(session.role)).map((item) => {
              const current = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href} aria-current={current ? 'page' : undefined}>
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="side-foot">
            <p className="signed-in">{roleLabel(session.role)}</p>
            <button type="button" className="btn quiet" onClick={signOut}>
              Sign out
            </button>
          </div>
        </aside>
        <div className="workspace">
          <main id="content">{children}</main>
        </div>
      </div>
    </>
  );
}

export function RoleNotice({ detail }: { detail: string }) {
  return (
    <section className="panel">
      <div className="panel-body">
        <h1>Not available for this role</h1>
        <p className="lede">{detail}</p>
      </div>
    </section>
  );
}
