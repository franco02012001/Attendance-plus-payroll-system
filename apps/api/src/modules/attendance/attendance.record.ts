export type AttendanceStatus = 'present' | 'late';

export type AttendanceRecord = {
  id: string;
  employeeId: string;
  workDate: string;
  clockIn: string;
  clockOut?: string;
  minutesWorked: number;
  status: AttendanceStatus;
  source: 'clock' | 'adjustment';
  adjustmentReason?: string;
};

export type AttendanceSummary = {
  scheduledDays: number;
  daysWithLog: number;
  minutesWorked: number;
};
