'use client';

import { useEffect, useState } from 'react';
import { NoticeForm } from '@/components/notice-form';
import { RoleNotice } from '@/components/shell';
import { Banner, Button, DataTable, Empty, Field, LoadMore, Loading, PageHeader, StatusBadge } from '@/components/ui';
import { apiSend, errorText } from '@/lib/api';
import { employeeName, formatMinutes, formatMoney } from '@/lib/format';
import { useSession } from '@/lib/session';
import { canReview, canWrite, type EmployeeRecord, type PayPeriodRecord, type PayslipRecord } from '@/lib/types';
import { usePagedList } from '@/lib/use-paged-list';

export function PayrollScreen() {
  const { session } = useSession();
  if (!session || !canReview(session.role)) {
    return <RoleNotice detail="Payroll is limited to administrators, HR, and managers." />;
  }
  return <PayrollWorkspace />;
}

function PayrollWorkspace() {
  const { session } = useSession();
  const write = session ? canWrite(session.role) : false;
  const admin = session?.role === 'admin';
  const periods = usePagedList<PayPeriodRecord>('/api/payroll/periods');
  const employees = usePagedList<EmployeeRecord>('/api/employees', 100);
  const names = new Map(employees.items.map((employee) => [employee.id, employeeName(employee)]));
  const [selected, setSelected] = useState<string>();
  const [slips, setSlips] = useState<PayslipRecord[]>([]);
  const [slipError, setSlipError] = useState<string>();
  const [actionError, setActionError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!selected || !session) return;
    let cancelled = false;
    setSlipError(undefined);
    apiSend<PayslipRecord[]>(`/api/payroll/payslips?payPeriodId=${selected}`, { token: session.accessToken })
      .then((rows) => {
        if (!cancelled) setSlips(rows);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setSlipError(errorText(caught));
      });
    return () => {
      cancelled = true;
    };
  }, [selected, session, revision]);

  async function run(payPeriodId: string) {
    setPending(true);
    setActionError(undefined);
    try {
      await apiSend('/api/payroll/runs', {
        method: 'POST',
        token: session?.accessToken,
        body: { payPeriodId },
      });
      setSelected(payPeriodId);
      setRevision((value) => value + 1);
      await periods.reload();
    } catch (caught) {
      setActionError(errorText(caught));
    } finally {
      setPending(false);
    }
  }

  async function release(payPeriodId: string) {
    setPending(true);
    setActionError(undefined);
    try {
      await apiSend(`/api/payroll/periods/${payPeriodId}/release`, {
        method: 'POST',
        token: session?.accessToken,
      });
      await periods.reload();
    } catch (caught) {
      setActionError(errorText(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <PageHeader title="Payroll" lede="Open a period, run it once, then read the payslips." />
      <div className="stack">
        {actionError ? <Banner tone="bad">{actionError}</Banner> : null}
        {write ? (
          <section className="panel">
            <div className="panel-head">
              <h2>New pay period</h2>
            </div>
            <div className="panel-body">
              <NoticeForm
                className="form-grid"
                submitLabel="Open period"
                success="Pay period opened."
                onSubmit={async (form, element) => {
                  const startDate = String(form.get('startDate') ?? '');
                  const endDate = String(form.get('endDate') ?? '');
                  if (endDate < startDate) throw new Error('End date is before the start date.');
                  await apiSend('/api/payroll/periods', {
                    method: 'POST',
                    token: session?.accessToken,
                    body: { startDate, endDate },
                  });
                  element.reset();
                  await periods.reload();
                }}
              >
                <Field id="period-start" label="Start">
                  <input id="period-start" name="startDate" type="date" required />
                </Field>
                <Field id="period-end" label="End">
                  <input id="period-end" name="endDate" type="date" required />
                </Field>
              </NoticeForm>
            </div>
          </section>
        ) : null}
        <section className="panel">
          <div className="panel-head">
            <h2>Periods</h2>
          </div>
          {periods.error ? (
            <div className="panel-body">
              <Banner tone="bad">{periods.error}</Banner>
            </div>
          ) : null}
          {periods.loading ? <Loading label="Loading pay periods" /> : null}
          {!periods.loading && !periods.error && periods.items.length === 0 ? <Empty title="No pay periods yet" /> : null}
          {periods.items.length > 0 ? (
            <DataTable
              caption="Pay periods"
              head={
                <>
                  <th>Dates</th>
                  <th>Status</th>
                  <th>Actions</th>
                </>
              }
            >
              {periods.items.map((period) => (
                <tr key={period.id}>
                  <td>
                    {period.startDate} – {period.endDate}
                  </td>
                  <td>
                    <StatusBadge value={period.status} />
                  </td>
                  <td>
                    <div className="actions">
                      <Button type="button" variant="quiet" onClick={() => setSelected(period.id)}>
                        Payslips
                      </Button>
                      {write && period.status === 'open' ? (
                        <Button type="button" disabled={pending} onClick={() => void run(period.id)}>
                          Run
                        </Button>
                      ) : null}
                      {admin && period.status === 'processing' ? (
                        <Button type="button" variant="quiet" disabled={pending} onClick={() => void release(period.id)}>
                          Release
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </DataTable>
          ) : null}
          <LoadMore show={Boolean(periods.nextCursor)} pending={periods.loadingMore} onClick={periods.loadMore} />
        </section>
        {selected ? (
          <section className="panel">
            <div className="panel-head">
              <h2>Payslips</h2>
            </div>
            {slipError ? (
              <div className="panel-body">
                <Banner tone="bad">{slipError}</Banner>
              </div>
            ) : null}
            {slips.length === 0 && !slipError ? <Empty title="No payslips for this period yet" /> : null}
            {slips.length > 0 ? (
              <DataTable
                caption="Payslips"
                head={
                  <>
                    <th>Employee</th>
                    <th className="num">Payable days</th>
                    <th className="num">Time</th>
                    <th className="num">Gross</th>
                    <th className="num">Deductions</th>
                    <th className="num">Net</th>
                  </>
                }
              >
                {slips.map((slip) => (
                  <tr key={slip.id}>
                    <td>{names.get(slip.employeeId) ?? 'Unknown employee'}</td>
                    <td className="num">
                      {slip.payableDays}/{slip.scheduledDays}
                    </td>
                    <td className="num">{formatMinutes(slip.minutesWorked)}</td>
                    <td className="num">{formatMoney(slip.gross, slip.currency)}</td>
                    <td className="num">{formatMoney(slip.deductionsTotal, slip.currency)}</td>
                    <td className="num">{formatMoney(slip.net, slip.currency)}</td>
                  </tr>
                ))}
              </DataTable>
            ) : null}
          </section>
        ) : null}
      </div>
    </>
  );
}
