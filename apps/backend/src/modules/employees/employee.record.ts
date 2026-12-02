import type { PayBasis } from '../../common/pay-basis';

export type EmployeeRecord = {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  departmentId: string;
  positionId: string;
  scheduleId: string;
  status: 'active' | 'inactive';
  payBasis: PayBasis;
  baseRate: number;
  hiredAt: string;
};
