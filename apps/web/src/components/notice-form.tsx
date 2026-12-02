'use client';

import { FormEvent, useState, type ReactNode } from 'react';
import { Banner, Button } from '@/components/ui';
import { errorText } from '@/lib/api';

export function NoticeForm({
  onSubmit,
  success,
  children,
  submitLabel,
  className = 'form',
}: {
  onSubmit: (form: FormData, element: HTMLFormElement) => Promise<void>;
  success: string;
  children: ReactNode;
  submitLabel: string;
  className?: string;
}) {
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setError(undefined);
    setNotice(undefined);
    try {
      await onSubmit(new FormData(form), form);
      setNotice(success);
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className={className} onSubmit={handle}>
      {error ? <Banner tone="bad">{error}</Banner> : null}
      {notice ? <Banner tone="ok">{notice}</Banner> : null}
      {children}
      <Button type="submit" disabled={pending}>
        {pending ? 'Saving…' : submitLabel}
      </Button>
    </form>
  );
}
