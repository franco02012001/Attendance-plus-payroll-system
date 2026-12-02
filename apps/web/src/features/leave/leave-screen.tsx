'use client';

import { useState } from 'react';
import { NoticeForm } from '@/components/notice-form';
import { Banner, Button, DataTable, Empty, Field, LoadMore, Loading, PageHeader, StatusBadge } from '@/components/ui';
import { apiSend, errorText } from '@/lib/api';
import { employeeName, titleCase } from '@/lib/format';
import { useSession } from '@/lib/session';
import { canReview, type EmployeeRecord, type LeaveRecord, type LeaveType } from '@/lib/types';
import { usePagedList } from '@/lib/use-paged-list';

export function LeaveScreen() {
  const { session } = useSession();
  const review = session ? canReview(session.role) : false;
  const requests = usePagedList<LeaveRecord>(review ? '/api/leave/requests' : null);
  const employees = usePagedList<EmployeeRecord>(review ? '/api/employees' : null, 100);
  const names = new Map(employees.items.map((employee) => [employee.id, employeeName(employee)]));
  const [decisionError, setDecisionError] = useState<string>();
  const [pendingId, setPendingId] = useState<string>();

  async function decide(id: string, status: 'approved' | 'rejected') {
    setPendingId(id);
    setDecisionError(undefined);
    try {
      await apiSend(`/api/leave/requests/${id}/decision`, {
        method: 'PATCH',
        token: session?.accessToken,
        body: { status },
      });
      await requests.reload();
    } catch (caught) {
      setDecisionError(errorText(caught));
    } finally {
      setPendingId(undefined);
    }
  }

  return (
    <>
      <PageHeader
        title="Leave"
        lede="Vacation and sick leave stay paid. Unpaid leave reduces the days payroll counts."
      />
      <div className="stack">
        <section className="panel">
          <div className="panel-head">
            <h2>Request</h2>
          </div>
          <div className="panel-body">
            {!review && !session?.employeeId ? (
              <Banner tone="info">This account is not linked to an employee record, so it cannot request leave.</Banner>
            ) : (
              <NoticeForm
                className="form-grid"
                submitLabel="Submit request"
                success="Leave request submitted."
                onSubmit={async (form, element) => {
                  const startDate = String(form.get('startDate') ?? '');
                  const endDate = String(form.get('endDate') ?? '');
                  if (endDate < startDate) throw new Error('End date is before the start date.');
                  await apiSend('/api/leave/requests', {
                    method: 'POST',
                    token: session?.accessToken,
                    body: {
                      employeeId: review ? String(form.get('employeeId') ?? '') : session?.employeeId,
                      type: String(form.get('type') ?? 'vacation') as LeaveType,
                      startDate,
                      endDate,
                    },
                  });
                  element.reset();
                  if (review) await requests.reload();
                }}
              >
                {review ? (
                  <Field id="leave-employee" label="Employee">
                    <select id="leave-employee" name="employeeId" required defaultValue="">
                      <option value="" disabled>
                        Select an employee
                      </option>
                      {employees.items.map((employee) => (
                        <option key={employee.id} value={employee.id}>
                          {employeeName(employee)}
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : null}
                <Field id="leave-type" label="Type">
                  <select id="leave-type" name="type" defaultValue="vacation">
                    <option value="vacation">Vacation</option>
                    <option value="sick">Sick</option>
                    <option value="unpaid">Unpaid</option>
                  </select>
                </Field>
                <Field id="leave-start" label="Start">
                  <input id="leave-start" name="startDate" type="date" required />
                </Field>
                <Field id="leave-end" label="End">
                  <input id="leave-end" name="endDate" type="date" required />
                </Field>
              </NoticeForm>
            )}
          </div>
        </section>
        {review ? (
          <section className="panel">
            <div className="panel-head">
              <h2>Requests</h2>
            </div>
            {decisionError ? (
              <div className="panel-body">
                <Banner tone="bad">{decisionError}</Banner>
              </div>
            ) : null}
            {requests.error ? (
              <div className="panel-body">
                <Banner tone="bad">{requests.error}</Banner>
              </div>
            ) : null}
            {requests.loading ? <Loading label="Loading leave" /> : null}
            {!requests.loading && !requests.error && requests.items.length === 0 ? <Empty title="No leave requests" /> : null}
            {requests.items.length > 0 ? (
              <DataTable
                caption="Leave requests"
                head={
                  <>
                    <th>Employee</th>
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Status</th>
                    <th>Decision</th>
                  </>
                }
              >
                {requests.items.map((request) => (
                  <tr key={request.id}>
                    <td>{names.get(request.employeeId) ?? 'Unknown employee'}</td>
                    <td>{titleCase(request.type)}</td>
                    <td>
                      {request.startDate} – {request.endDate}
                    </td>
                    <td>
                      <StatusBadge value={request.status} />
                    </td>
                    <td>
                      {request.status === 'pending' ? (
                        <div className="actions">
                          <Button type="button" disabled={pendingId === request.id} onClick={() => void decide(request.id, 'approved')}>
                            Approve
                          </Button>
                          <Button
                            type="button"
                            variant="quiet"
                            disabled={pendingId === request.id}
                            onClick={() => void decide(request.id, 'rejected')}
                          >
                            Reject
                          </Button>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </DataTable>
            ) : null}
            <LoadMore show={Boolean(requests.nextCursor)} pending={requests.loadingMore} onClick={requests.loadMore} />
          </section>
        ) : null}
      </div>
    </>
  );
}
