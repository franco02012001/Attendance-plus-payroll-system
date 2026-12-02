export type DepartmentRecord = {
  id: string;
  name: string;
  code: string;
};

export type PositionRecord = {
  id: string;
  name: string;
  departmentId: string;
};

export type ScheduleRecord = {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  workDays: number[];
  graceMinutes: number;
};
