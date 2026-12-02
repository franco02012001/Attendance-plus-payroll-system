'use client';

import { useMemo, useState } from 'react';
import { NoticeForm } from '@/components/notice-form';
import { Banner, Button, DataTable, Empty, Field, LoadMore, Loading, PageHeader, StatusBadge } from '@/components/ui';
import { apiSend, errorText } from '@/lib/api';
import { employeeName, formatRate, majorToMinor, today } from '@/lib/format';
import { useSession } from '@/lib/session';
import {
  canWrite,
  type DepartmentRecord,
  type EmployeeRecord,
  type PayBasis,
  type PositionRecord,
  type ScheduleRecord,
} from '@/lib/types';
import { usePagedList } from '@/lib/use-paged-list';

export function EmployeesScreen() {
  const { session } = useSession();
  const write = session ? canWrite(session.role) : false;
  const employees = usePagedList<EmployeeRecord>('/api/employees');
  const departments = usePagedList<DepartmentRecord>('/api/departments', 100);
  const positions = usePagedList<PositionRecord>('/api/positions', 100);
  const schedules = usePagedList<ScheduleRecord>('/api/schedules', 100);
  const [departmentId, setDepartmentId] = useState('');
  const [confirmId, setConfirmId] = useState<string>();
  const [actionError, setActionError] = useState<string>();
  const departmentNames = useMemo(
    () => new Map(departments.items.map((department) => [department.id, department.name])),
    [departments.items],
  );
  const orgError = departments.error ?? positions.error ?? schedules.error;
  const orgLoading = departments.loading || positions.loading || schedules.loading;
  const needsSetup =
    !orgLoading && !orgError && (departments.items.length === 0 || positions.items.length === 0 || schedules.items.length === 0);
  const positionChoices = positions.items.filter((position) => position.departmentId === departmentId);

  return (
    <>
      <PageHeader title="Employees" lede="Each person has one department, one position, one schedule, and a pay basis." />
      <div className="stack">
        {employees.error ? <Banner tone="bad">{employees.error}</Banner> : null}
        {actionError ? <Banner tone="bad">{actionError}</Banner> : null}
        {write ? (
          <section className="panel">
            <div className="panel-head">
              <h2>Add employee</h2>
            </div>
            <div className="panel-body">
              {orgLoading ? <Loading label="Loading organization" /> : null}
              {orgError ? <Banner tone="bad">{orgError}</Banner> : null}
              {needsSetup ? (
                <Banner tone="info">Add a department, a position, and a schedule before adding people.</Banner>
              ) : null}
              {!orgLoading && !orgError && !needsSetup ? (
                <NoticeForm
                  className="form-grid"
                  submitLabel="Add employee"
                  success="Employee added."
                  onSubmit={async (form, element) => {
                    await apiSend('/api/employees', {
                      method: 'POST',
                      token: session?.accessToken,
                      body: {
                        employeeNumber: String(form.get('employeeNumber') ?? ''),
                        firstName: String(form.get('firstName') ?? ''),
                        lastName: String(form.get('lastName') ?? ''),
                        email: String(form.get('email') ?? ''),
                        departmentId,
                        positionId: String(form.get('positionId') ?? ''),
                        scheduleId: String(form.get('scheduleId') ?? ''),
                        payBasis: String(form.get('payBasis') ?? 'monthly') as PayBasis,
                        baseRate: majorToMinor(String(form.get('baseRate') ?? '')),
                        hiredAt: String(form.get('hiredAt') ?? ''),
                      },
                    });
                    element.reset();
                    setDepartmentId('');
                    await employees.reload();
                  }}
                >
                  <Field id="employee-number" label="Employee number">
                    <input id="employee-number" name="employeeNumber" required />
                  </Field>
                  <Field id="employee-hired" label="Hired">
                    <input id="employee-hired" name="hiredAt" type="date" required defaultValue={today()} />
                  </Field>
                  <Field id="employee-first" label="First name">
                    <input id="employee-first" name="firstName" autoComplete="given-name" required />
                  </Field>
                  <Field id="employee-last" label="Last name">
                    <input id="employee-last" name="lastName" autoComplete="family-name" required />
                  </Field>
                  <Field id="employee-email" label="Email" hint="Used only as the employee contact, not as a login.">
                    <input id="employee-email" name="email" type="email" autoComplete="email" required />
                  </Field>
                  <Field id="employee-basis" label="Pay basis">
                    <select id="employee-basis" name="payBasis" defaultValue="monthly">
                      <option value="monthly">Monthly</option>
                      <option value="daily">Daily</option>
                      <option value="hourly">Hourly</option>
                    </select>
                  </Field>
                  <Field id="employee-department" label="Department">
                    <select
                      id="employee-department"
                      value={departmentId}
                      required
                      onChange={(event) => setDepartmentId(event.target.value)}
                    >
                      <option value="">Select a department</option>
                      {departments.items.map((department) => (
                        <option key={department.id} value={department.id}>
                          {department.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field id="employee-position" label="Position">
                    <select id="employee-position" name="positionId" required defaultValue="">
                      <option value="" disabled>
                        Select a position
                      </option>
                      {positionChoices.map((position) => (
                        <option key={position.id} value={position.id}>
                          {position.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field id="employee-schedule" label="Schedule">
                    <select id="employee-schedule" name="scheduleId" required defaultValue="">
                      <option value="" disabled>
                        Select a schedule
                      </option>
                      {schedules.items.map((schedule) => (
                        <option key={schedule.id} value={schedule.id}>
                          {schedule.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field id="employee-rate" label="Base rate" hint="Major units, such as 1500.00. Payroll stores the minor units.">
                    <input id="employee-rate" name="baseRate" inputMode="decimal" min={0} step="0.01" required />
                  </Field>
                </NoticeForm>
              ) : null}
            </div>
          </section>
        ) : null}
        <section className="panel">
          {employees.loading ? <Loading label="Loading employees" /> : null}
          {!employees.loading && !employees.error && employees.items.length === 0 ? (
            <Empty title="No employees yet" detail="People appear here after HR adds them." />
          ) : null}
          {employees.items.length > 0 ? (
            <DataTable
              caption="Employees"
              head={
                <>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Pay</th>
                  <th>Status</th>
                  {write ? <th>Action</th> : null}
                </>
              }
            >
              {employees.items.map((employee) => (
                <tr key={employee.id}>
                  <td>
                    <span className="primary-cell">{employeeName(employee)}</span>
                    <span className="meta">{employee.employeeNumber}</span>
                  </td>
                  <td>{departmentNames.get(employee.departmentId) ?? 'Unknown department'}</td>
                  <td>
                    <span className="primary-cell">{formatRate(employee.baseRate)}</span>
                    <span className="meta">{employee.payBasis}</span>
                  </td>
                  <td>
                    <StatusBadge value={employee.status} />
                  </td>
                  {write ? (
                    <td>
                      {employee.status === 'active' ? (
                        confirmId === employee.id ? (
                          <div className="actions">
                            <Button
                              type="button"
                              variant="danger"
                              onClick={() => {
                                void (async () => {
                                  try {
                                    await apiSend(`/api/employees/${employee.id}`, {
                                      method: 'PATCH',
                                      token: session?.accessToken,
                                      body: { status: 'inactive' },
                                    });
                                    setConfirmId(undefined);
                                    setActionError(undefined);
                                    await employees.reload();
                                  } catch (caught) {
                                    setActionError(errorText(caught));
                                  }
                                })();
                              }}
                            >
                              Confirm
                            </Button>
                            <Button type="button" variant="quiet" onClick={() => setConfirmId(undefined)}>
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button type="button" variant="quiet" onClick={() => setConfirmId(employee.id)}>
                            Deactivate
                          </Button>
                        )
                      ) : (
                        '—'
                      )}
                    </td>
                  ) : null}
                </tr>
              ))}
            </DataTable>
          ) : null}
          <LoadMore show={Boolean(employees.nextCursor)} pending={employees.loadingMore} onClick={employees.loadMore} />
        </section>
      </div>
    </>
  );
}
