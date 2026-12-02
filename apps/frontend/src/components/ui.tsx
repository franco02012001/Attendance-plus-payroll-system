import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { titleCase } from '@/lib/format';

export function PageHeader({ title, lede }: { title: string; lede: string }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        <p className="lede">{lede}</p>
      </div>
    </header>
  );
}

export function Button({
  variant = 'primary',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'quiet' | 'danger' }) {
  return <button className={`btn ${variant}`} {...props} />;
}

export function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

export function Banner({ tone, children }: { tone: 'ok' | 'bad' | 'info'; children: ReactNode }) {
  return (
    <p className={`banner ${tone}`} role={tone === 'bad' ? 'alert' : 'status'}>
      {children}
    </p>
  );
}

const OK = new Set(['active', 'approved', 'processed', 'present', 'paid']);
const WARN = new Set(['pending', 'open', 'late', 'processing']);
const BAD = new Set(['inactive', 'rejected', 'unpaid']);

export function StatusBadge({ value }: { value: string }) {
  const tone = OK.has(value) ? 'ok' : WARN.has(value) ? 'warn' : BAD.has(value) ? 'bad' : '';
  return <span className={`badge ${tone}`}>{titleCase(value)}</span>;
}

export function DataTable({ caption, head, children }: { caption: string; head: ReactNode; children: ReactNode }) {
  return (
    <div className="table-wrap">
      <table>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>{head}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Empty({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      {detail ? <p>{detail}</p> : null}
    </div>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <p className="loading" role="status">
      {label}
    </p>
  );
}

export function LoadMore({ show, pending, onClick }: { show: boolean; pending: boolean; onClick: () => void }) {
  if (!show) return null;
  return (
    <div className="panel-body">
      <Button type="button" variant="quiet" onClick={onClick} disabled={pending}>
        {pending ? 'Loading…' : 'Load more'}
      </Button>
    </div>
  );
}
