'use client';

import { FormEvent, useState } from 'react';
import { RoleNotice } from '@/components/shell';
import { Banner, Button, DataTable, Empty, Field, LoadMore, Loading, PageHeader, StatusBadge } from '@/components/ui';
import { ClockForm } from '@/features/attendance/clock-form';
import { apiSend, errorText } from '@/lib/api';
import { currentMonth, employeeName, formatClock, formatMinutes } from '@/lib/format';
import { useSession } from '@/lib/session';
import { canReview, canWrite, type AttendanceRecord, type EmployeeRecord } from '@/lib/types';
import { usePagedList } from '@/lib/use-paged-list';

export function AttendanceScreen() {
  const { session } = useSession();
  const review = session ? canReview(session.role) : false;
  const write = session ? canWrite(session.role) : false;
  const initial = currentMonth();
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [employeeId, setEmployeeId] = useState('');
  const rangeError = from && to && to < from ? 'End date is before the start date.' : undefined;
  const path =
    review && !rangeError ? `/api/attendance?from=${from}&to=${to}${employeeId ? `&employeeId=${employeeId}` : ''}` : null;
  const logs = usePagedList<AttendanceRecord>(path);
  const employees = usePagedList<EmployeeRecord>(review ? '/api/employees' : null, 100);
  const names = new Map(employees.items.map((employee) => [employee.id, employeeName(employee)]));

  return (
    <>
      <PageHeader title="Attendance" lede="One clock record per employee per work date. The second clock closes the day." />
      <div className="stack">
        <section className="panel">
          <div className="panel-head">
            <h2>Clock</h2>
          </div>
          <div className="panel-body">
            <ClockForm
              employeeId={session?.employeeId}
              locked={!review}
              employees={employees.items}
              onClocked={() => void logs.reload()}
            />
          </div>
        </section>
        {review ? (
          <>
            <section className="panel">
              <div className="panel-body">
                <div className="filters">
                  {rangeError ? <Banner tone="bad">{rangeError}</Banner> : null}
                  {logs.error ? <Banner tone="bad">{logs.error}</Banner> : null}
                  <div className="form-grid">
                    <Field id="attendance-from" label="From">
                      <input id="attendance-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} required />
                    </Field>
                    <Field id="attendance-to" label="To">
                      <input id="attendance-to" type="date" value={to} onChange={(event) => setTo(event.target.value)} required />
                    </Field>
                    <Field id="attendance-employee" label="Employee">
                      <select id="attendance-employee" value={employeeId} onChange={(event) => setEmployeeId(event.target.value)}>
                        <option value="">All employees</option>
                        {employees.items.map((employee) => (
                          <option key={employee.id} value={employee.id}>
                            {employeeName(employee)}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                </div>
              </div>
              {logs.loading ? <Loading label="Loading attendance" /> : null}
              {!logs.loading && !logs.error && !rangeError && logs.items.length === 0 ? (
                <Empty title="No attendance in this range" />
              ) : null}
              {logs.items.length > 0 ? (
                <DataTable
                  caption="Attendance"
                  head={
                    <>
                      <th>Employee</th>
                      <th>Work date</th>
                      <th>In</th>
                      <th>Out</th>
                      <th className="num">Time</th>
                      <th>Status</th>
                    </>
                  }
                >
                  {logs.items.map((log) => (
                    <tr key={log.id}>
                      <td>
                        <span className="primary-cell">{names.get(log.employeeId) ?? 'Unknown employee'}</span>
                        {log.adjustmentReason ? <span className="meta">{log.adjustmentReason}</span> : null}
                      </td>
                      <td>{log.workDate}</td>
                      <td>{formatClock(log.clockIn)}</td>
                      <td>{formatClock(log.clockOut)}</td>
                      <td className="num">{formatMinutes(log.minutesWorked)}</td>
                      <td>
                        <StatusBadge value={log.status} />
                      </td>
                    </tr>
                  ))}
                </DataTable>
              ) : null}
              <LoadMore show={Boolean(logs.nextCursor)} pending={logs.loadingMore} onClick={logs.loadMore} />
            </section>
            {write ? <AdjustmentForm employees={employees.items} onSaved={() => void logs.reload()} /> : null}
          </>
        ) : session && !session.employeeId ? (
          <RoleNotice detail="Clocking needs an employee record on this account. An administrator can link one." />
        ) : null}
      </div>
    </>
  );
}

function AdjustmentForm({ employees, onSaved }: { employees: EmployeeRecord[]; onSaved: () => void }) {
  const { session } = useSession();
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const clockIn = new Date(String(data.get('clockIn') ?? ''));
    const clockOut = new Date(String(data.get('clockOut') ?? ''));
    if (Number.isNaN(clockIn.getTime()) || Number.isNaN(clockOut.getTime()) || clockOut <= clockIn) {
      setError('Clock-out must be after clock-in.');
      setNotice(undefined);
      return;
    }
    setPending(true);
    setError(undefined);
    setNotice(undefined);
    try {
      await apiSend('/api/attendance/adjustments', {
        method: 'POST',
        token: session?.accessToken,
        body: {
          employeeId: String(data.get('employeeId') ?? ''),
          workDate: String(data.get('workDate') ?? ''),
          clockIn: clockIn.toISOString(),
          clockOut: clockOut.toISOString(),
          reason: String(data.get('reason') ?? ''),
        },
      });
      form.reset();
      setNotice('Attendance corrected.');
      onSaved();
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Correction</h2>
      </div>
      <div className="panel-body">
        <form className="form-grid" onSubmit={onSubmit}>
          {error ? (
            <div className="wide">
              <Banner tone="bad">{error}</Banner>
            </div>
          ) : null}
          {notice ? (
            <div className="wide">
              <Banner tone="ok">{notice}</Banner>
            </div>
          ) : null}
          <Field id="adjust-employee" label="Employee">
            <select id="adjust-employee" name="employeeId" required defaultValue="">
              <option value="" disabled>
                Select an employee
              </option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employeeName(employee)}
                </option>
              ))}
            </select>
          </Field>
          <Field id="adjust-date" label="Work date">
            <input id="adjust-date" name="workDate" type="date" required />
          </Field>
          <Field id="adjust-in" label="Clock in">
            <input id="adjust-in" name="clockIn" type="datetime-local" required />
          </Field>
          <Field id="adjust-out" label="Clock out">
            <input id="adjust-out" name="clockOut" type="datetime-local" required />
          </Field>
          <div className="wide">
            <Field id="adjust-reason" label="Reason">
              <input id="adjust-reason" name="reason" required />
            </Field>
          </div>
          <div className="wide">
            <Button type="submit" disabled={pending}>
              {pending ? 'Saving…' : 'Save correction'}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
