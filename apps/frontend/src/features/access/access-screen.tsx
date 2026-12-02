'use client';

import { NoticeForm } from '@/components/notice-form';
import { RoleNotice } from '@/components/shell';
import { Field, PageHeader } from '@/components/ui';
import { apiSend } from '@/lib/api';
import { employeeName } from '@/lib/format';
import { useSession } from '@/lib/session';
import { ROLES, type EmployeeRecord, type Role } from '@/lib/types';
import { usePagedList } from '@/lib/use-paged-list';

export function AccessScreen() {
  const { session } = useSession();
  const employees = usePagedList<EmployeeRecord>(session?.role === 'admin' ? '/api/employees' : null, 100);
  if (!session || session.role !== 'admin') {
    return <RoleNotice detail="Only an administrator can create sign-in accounts." />;
  }

  return (
    <>
      <PageHeader title="Access" lede="Create a sign-in. Employee accounts must point at an employee record." />
      <section className="panel">
        <div className="panel-body">
          <NoticeForm
            className="form-grid"
            submitLabel="Create account"
            success="Account created. Share the password directly with that person."
            onSubmit={async (form, element) => {
              const role = String(form.get('role') ?? 'employee') as Role;
              const employeeId = String(form.get('employeeId') ?? '');
              if (role === 'employee' && !employeeId) throw new Error('Choose the employee record for this account.');
              await apiSend('/api/auth/users', {
                method: 'POST',
                token: session.accessToken,
                body: {
                  email: String(form.get('email') ?? ''),
                  password: String(form.get('password') ?? ''),
                  role,
                  employeeId: employeeId || undefined,
                },
              });
              element.reset();
            }}
          >
            <Field id="access-email" label="Email">
              <input id="access-email" name="email" type="email" autoComplete="off" required />
            </Field>
            <Field id="access-password" label="Temporary password" hint="8 to 72 characters.">
              <input id="access-password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
            </Field>
            <Field id="access-role" label="Role">
              <select id="access-role" name="role" defaultValue="employee">
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role === 'hr' ? 'HR' : role.charAt(0).toUpperCase() + role.slice(1)}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="access-employee" label="Employee record" hint="Required when the role is Employee.">
              <select id="access-employee" name="employeeId" defaultValue="">
                <option value="">None</option>
                {employees.items.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employeeName(employee)}
                  </option>
                ))}
              </select>
            </Field>
          </NoticeForm>
        </div>
      </section>
    </>
  );
}
