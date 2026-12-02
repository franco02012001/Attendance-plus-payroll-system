'use client';

import { useState } from 'react';
import { NoticeForm } from '@/components/notice-form';
import { Banner, DataTable, Empty, Field, LoadMore, Loading, PageHeader } from '@/components/ui';
import { apiSend } from '@/lib/api';
import { formatWorkDays } from '@/lib/format';
import { useSession } from '@/lib/session';
import { canWrite, type DepartmentRecord, type PositionRecord, type ScheduleRecord } from '@/lib/types';
import { usePagedList } from '@/lib/use-paged-list';

const DAYS = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

export function OrganizationScreen() {
  const { session } = useSession();
  const write = session ? canWrite(session.role) : false;
  const departments = usePagedList<DepartmentRecord>('/api/departments');
  const positions = usePagedList<PositionRecord>('/api/positions');
  const schedules = usePagedList<ScheduleRecord>('/api/schedules');
  const [workDays, setWorkDays] = useState<number[]>([1, 2, 3, 4, 5]);

  return (
    <>
      <PageHeader
        title="Organization"
        lede="Departments, positions, and schedules are the setup payroll and attendance both read."
      />
      <div className="stack">
        <section className="panel">
          <div className="panel-head">
            <h2>Departments</h2>
          </div>
          <div className="split">
            {write ? (
              <div className="panel-body">
                <NoticeForm
                  submitLabel="Add department"
                  success="Department added."
                  onSubmit={async (form, element) => {
                    await apiSend('/api/departments', {
                      method: 'POST',
                      token: session?.accessToken,
                      body: { name: String(form.get('name') ?? ''), code: String(form.get('code') ?? '') },
                    });
                    element.reset();
                    await departments.reload();
                  }}
                >
                  <Field id="department-name" label="Name">
                    <input id="department-name" name="name" required />
                  </Field>
                  <Field id="department-code" label="Code">
                    <input id="department-code" name="code" required maxLength={12} />
                  </Field>
                </NoticeForm>
              </div>
            ) : null}
            <DepartmentTable list={departments} />
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Positions</h2>
          </div>
          <div className="split">
            {write ? (
              <div className="panel-body">
                <NoticeForm
                  submitLabel="Add position"
                  success="Position added."
                  onSubmit={async (form, element) => {
                    await apiSend('/api/positions', {
                      method: 'POST',
                      token: session?.accessToken,
                      body: { name: String(form.get('name') ?? ''), departmentId: String(form.get('departmentId') ?? '') },
                    });
                    element.reset();
                    await positions.reload();
                  }}
                >
                  <Field id="position-name" label="Name">
                    <input id="position-name" name="name" required />
                  </Field>
                  <Field id="position-department" label="Department">
                    <select id="position-department" name="departmentId" required defaultValue="">
                      <option value="" disabled>
                        Select a department
                      </option>
                      {departments.items.map((department) => (
                        <option key={department.id} value={department.id}>
                          {department.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                </NoticeForm>
              </div>
            ) : null}
            <PositionTable list={positions} departments={departments.items} />
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Schedules</h2>
          </div>
          <div className="split">
            {write ? (
              <div className="panel-body">
                <NoticeForm
                  submitLabel="Add schedule"
                  success="Schedule added."
                  onSubmit={async (form, element) => {
                    if (workDays.length === 0) throw new Error('Choose at least one work day');
                    await apiSend('/api/schedules', {
                      method: 'POST',
                      token: session?.accessToken,
                      body: {
                        name: String(form.get('name') ?? ''),
                        startTime: String(form.get('startTime') ?? ''),
                        endTime: String(form.get('endTime') ?? ''),
                        graceMinutes: Number(form.get('graceMinutes') ?? 0),
                        workDays,
                      },
                    });
                    element.reset();
                    setWorkDays([1, 2, 3, 4, 5]);
                    await schedules.reload();
                  }}
                >
                  <Field id="schedule-name" label="Name">
                    <input id="schedule-name" name="name" required />
                  </Field>
                  <Field id="schedule-start" label="Start">
                    <input id="schedule-start" name="startTime" type="time" required defaultValue="09:00" />
                  </Field>
                  <Field id="schedule-end" label="End">
                    <input id="schedule-end" name="endTime" type="time" required defaultValue="18:00" />
                  </Field>
                  <Field id="schedule-grace" label="Grace minutes" hint="Late starts after the start time plus this grace.">
                    <input id="schedule-grace" name="graceMinutes" type="number" min={0} max={180} defaultValue={0} required />
                  </Field>
                  <fieldset>
                    <legend>Work days</legend>
                    <div className="days">
                      {DAYS.map((day) => (
                        <label key={day.value}>
                          <input
                            type="checkbox"
                            checked={workDays.includes(day.value)}
                            onChange={() =>
                              setWorkDays((current) =>
                                current.includes(day.value)
                                  ? current.filter((value) => value !== day.value)
                                  : [...current, day.value],
                              )
                            }
                          />
                          {day.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </NoticeForm>
              </div>
            ) : null}
            <ScheduleTable list={schedules} />
          </div>
        </section>
      </div>
    </>
  );
}

function DepartmentTable({ list }: { list: ReturnType<typeof usePagedList<DepartmentRecord>> }) {
  if (list.error) {
    return (
      <div className="panel-body">
        <Banner tone="bad">{list.error}</Banner>
      </div>
    );
  }
  if (list.loading) return <Loading label="Loading departments" />;
  if (list.items.length === 0) return <Empty title="No departments yet" detail="Add one before creating positions." />;
  return (
    <div>
      <DataTable
        caption="Departments"
        head={
          <>
            <th>Name</th>
            <th>Code</th>
          </>
        }
      >
        {list.items.map((department) => (
          <tr key={department.id}>
            <td>{department.name}</td>
            <td>{department.code}</td>
          </tr>
        ))}
      </DataTable>
      <LoadMore show={Boolean(list.nextCursor)} pending={list.loadingMore} onClick={list.loadMore} />
    </div>
  );
}

function PositionTable({
  list,
  departments,
}: {
  list: ReturnType<typeof usePagedList<PositionRecord>>;
  departments: DepartmentRecord[];
}) {
  const names = new Map(departments.map((department) => [department.id, department.name]));
  if (list.error) {
    return (
      <div className="panel-body">
        <Banner tone="bad">{list.error}</Banner>
      </div>
    );
  }
  if (list.loading) return <Loading label="Loading positions" />;
  if (list.items.length === 0) return <Empty title="No positions yet" />;
  return (
    <div>
      <DataTable
        caption="Positions"
        head={
          <>
            <th>Name</th>
            <th>Department</th>
          </>
        }
      >
        {list.items.map((position) => (
          <tr key={position.id}>
            <td>{position.name}</td>
            <td>{names.get(position.departmentId) ?? 'Unknown department'}</td>
          </tr>
        ))}
      </DataTable>
      <LoadMore show={Boolean(list.nextCursor)} pending={list.loadingMore} onClick={list.loadMore} />
    </div>
  );
}

function ScheduleTable({ list }: { list: ReturnType<typeof usePagedList<ScheduleRecord>> }) {
  if (list.error) {
    return (
      <div className="panel-body">
        <Banner tone="bad">{list.error}</Banner>
      </div>
    );
  }
  if (list.loading) return <Loading label="Loading schedules" />;
  if (list.items.length === 0) return <Empty title="No schedules yet" />;
  return (
    <div>
      <DataTable
        caption="Schedules"
        head={
          <>
            <th>Name</th>
            <th>Hours</th>
            <th>Days</th>
            <th className="num">Grace</th>
          </>
        }
      >
        {list.items.map((schedule) => (
          <tr key={schedule.id}>
            <td>{schedule.name}</td>
            <td>
              {schedule.startTime}–{schedule.endTime}
            </td>
            <td>{formatWorkDays(schedule.workDays)}</td>
            <td className="num">{schedule.graceMinutes}m</td>
          </tr>
        ))}
      </DataTable>
      <LoadMore show={Boolean(list.nextCursor)} pending={list.loadingMore} onClick={list.loadMore} />
    </div>
  );
}
