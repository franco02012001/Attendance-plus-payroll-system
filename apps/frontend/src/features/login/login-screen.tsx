'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { Banner, Button, Field } from '@/components/ui';
import { apiSend, errorText } from '@/lib/api';
import { useSession } from '@/lib/session';
import type { Role, Session } from '@/lib/types';

export function LoginScreen() {
  const { session, ready, signIn } = useSession();
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (ready && session) router.replace('/');
  }, [ready, session, router]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(undefined);
    try {
      const login = await apiSend<{ accessToken: string; role: Role }>('/api/auth/login', {
        method: 'POST',
        body: { email: String(form.get('email') ?? ''), password: String(form.get('password') ?? '') },
      });
      const me = await apiSend<{ userId: string; role: Role; employeeId?: string }>('/api/auth/me', {
        token: login.accessToken,
      });
      const next: Session = {
        accessToken: login.accessToken,
        userId: me.userId,
        role: me.role,
        employeeId: me.employeeId,
      };
      signIn(next);
      router.replace('/');
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setPending(false);
    }
  }

  if (!ready || session) return <p className="boot">Checking your session</p>;

  return (
    <div className="login">
      <section className="login-brand">
        <div>
          <span className="mark">AP</span>
          <h1>Attendance + Payroll</h1>
          <p>One company. Time, leave, and pay stay in separate steps so a change in one place stays visible in the next.</p>
          <ol>
            <li>Set departments, positions, and schedules.</li>
            <li>Add employees and their pay basis.</li>
            <li>Record attendance and decide leave.</li>
            <li>Run one pay period and read the payslips.</li>
          </ol>
        </div>
      </section>
      <section className="login-panel">
        <div className="login-card">
          <h2>Sign in</h2>
          <p className="lede">An administrator creates each account.</p>
          <form className="form" onSubmit={onSubmit} style={{ marginTop: 16 }}>
            {error ? <Banner tone="bad">{error}</Banner> : null}
            <Field id="email" label="Email">
              <input id="email" name="email" type="email" autoComplete="username" required />
            </Field>
            <Field id="password" label="Password">
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                minLength={8}
                maxLength={72}
                required
              />
            </Field>
            <Button type="submit" disabled={pending}>
              {pending ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}
