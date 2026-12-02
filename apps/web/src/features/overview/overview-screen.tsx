'use client';

import Link from 'next/link';
import { Banner, Empty, Loading, PageHeader, StatusBadge } from '@/components/ui';
import { ClockForm } from '@/features/attendance/clock-form';
import { titleCase } from '@/lib/format';
import { useSession } from '@/lib/session';
import { canReview, type LeaveRecord, type PayPeriodRecord } from '@/lib/types';
import { usePagedList } from '@/lib/use-paged-list';

export function OverviewScreen() {
  const { session } = useSession();
  const review = session ? canReview(session.role) : false;
  const leave = usePagedList<LeaveRecord>(review ? '/api/leave/requests?status=pending' : null, 5);
  const periods = usePagedList<PayPeriodRecord>(review ? '/api/payroll/periods' : null, 20);
  const openPeriods = periods.items.filter((period) => period.status === 'open');

  return (
    <>
      <PageHeader title="Overview" lede="Decisions that are waiting, and the daily clock." />
      <div className="stack">
        <section className="panel">
          <div className="panel-head">
            <h2>Clock</h2>
          </div>
          <div className="panel-body">
            <ClockForm employeeId={session?.employeeId} locked />
          </div>
        </section>
        {review ? (
          <div className="grid-2">
            <section className="panel">
              <div className="panel-head">
                <h2>Leave waiting</h2>
                <Link href="/leave">Open leave</Link>
              </div>
              {leave.error ? (
                <div className="panel-body">
                  <Banner tone="bad">{leave.error}</Banner>
                </div>
              ) : null}
              {leave.loading ? <Loading label="Loading leave" /> : null}
              {!leave.loading && !leave.error && leave.items.length === 0 ? (
                <Empty title="No leave is waiting" detail="New requests will show here." />
              ) : null}
              <ul className="queue">
                {leave.items.map((request) => (
                  <li key={request.id}>
                    <span>
                      {titleCase(request.type)} · {request.startDate} – {request.endDate}
                    </span>
                    <StatusBadge value={request.status} />
                  </li>
                ))}
              </ul>
            </section>
            <section className="panel">
              <div className="panel-head">
                <h2>Open pay periods</h2>
                <Link href="/payroll">Open payroll</Link>
              </div>
              {periods.error ? (
                <div className="panel-body">
                  <Banner tone="bad">{periods.error}</Banner>
                </div>
              ) : null}
              {periods.loading ? <Loading label="Loading pay periods" /> : null}
              {!periods.loading && !periods.error && openPeriods.length === 0 ? (
                <Empty title="No open pay period" detail="Create one when the cutoff date is ready." />
              ) : null}
              <ul className="queue">
                {openPeriods.map((period) => (
                  <li key={period.id}>
                    <span>
                      {period.startDate} – {period.endDate}
                    </span>
                    <StatusBadge value={period.status} />
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : (
          <section className="panel">
            <div className="panel-body">
              <p>Request leave before the pay period closes. HR decides it, and payroll reads that decision.</p>
              <div className="actions" style={{ marginTop: 12 }}>
                <Link className="btn" href="/leave">
                  Request leave
                </Link>
                <Link className="btn quiet" href="/attendance">
                  Attendance
                </Link>
              </div>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
