'use client';

import { FormEvent, useState } from 'react';
import { Banner, Button, Field } from '@/components/ui';
import { apiSend, errorText } from '@/lib/api';
import { employeeName } from '@/lib/format';
import { useSession } from '@/lib/session';

export function ClockForm({
  employeeId,
  locked,
  employees = [],
  onClocked,
}: {
  employeeId?: string;
  locked?: boolean;
  employees?: { id: string; firstName: string; lastName: string }[];
  onClocked?: () => void;
}) {
  const { session } = useSession();
  const [selected, setSelected] = useState(employeeId ?? '');
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, setPending] = useState(false);
  const target = locked ? employeeId : selected;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!target || !session) return;
    setPending(true);
    setError(undefined);
    setNotice(undefined);
    try {
      await apiSend('/api/attendance/clock', {
        method: 'POST',
        token: session.accessToken,
        body: { employeeId: target },
      });
      setNotice('Clock recorded. A second clock closes the day.');
      onClocked?.();
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setPending(false);
    }
  }

  if (locked && !employeeId) {
    return <Banner tone="info">This account is not linked to an employee record, so it cannot clock.</Banner>;
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      {error ? <Banner tone="bad">{error}</Banner> : null}
      {notice ? <Banner tone="ok">{notice}</Banner> : null}
      {locked ? (
        <p>The clock uses the server time for your employee record.</p>
      ) : (
        <Field id="clock-employee" label="Employee">
          <select id="clock-employee" value={selected} onChange={(event) => setSelected(event.target.value)} required>
            <option value="">Select an employee</option>
            {employees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employeeName(employee)}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Button type="submit" disabled={pending || !target}>
        {pending ? 'Recording…' : 'Clock'}
      </Button>
    </form>
  );
}
