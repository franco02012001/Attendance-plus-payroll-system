import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { pageResult, type Page } from '../../common/page';
import type { PayPeriodRecord, PayPeriodStatus, PayslipDraft, PayslipRecord } from './payroll.record';
import { PayPeriod } from './schemas/pay-period.schema';
import { Payslip } from './schemas/payslip.schema';

type PeriodRow = PayPeriod & { _id: Types.ObjectId };
type PayslipRow = Payslip & { _id: Types.ObjectId };

@Injectable()
export class PayrollRepository {
  constructor(
    @InjectModel(PayPeriod.name) private readonly periods: Model<PayPeriod>,
    @InjectModel(Payslip.name) private readonly payslips: Model<Payslip>,
  ) {}

  async createPeriod(input: { startDate: string; endDate: string }): Promise<PayPeriodRecord> {
    const created = await this.periods.create({ ...input, status: 'open' });
    return this.toPeriod(created);
  }

  async findOverlap(startDate: string, endDate: string): Promise<PayPeriodRecord | null> {
    const row = await this.periods
      .findOne({ startDate: { $lte: endDate }, endDate: { $gte: startDate } })
      .lean<PeriodRow>()
      .exec();
    return row ? this.toPeriod(row) : null;
  }

  async listPeriods(limit: number, cursor?: Types.ObjectId): Promise<Page<PayPeriodRecord>> {
    const rows = await this.periods
      .find(cursor ? { _id: { $lt: cursor } } : {})
      .sort({ _id: -1 })
      .limit(limit + 1)
      .lean<PeriodRow[]>()
      .exec();
    return pageResult(rows.map((row) => this.toPeriod(row)), limit);
  }

  async claim(id: string): Promise<PayPeriodRecord | null> {
    const row = await this.periods
      .findOneAndUpdate({ _id: id, status: 'open' }, { status: 'processing' }, { new: true })
      .lean<PeriodRow>()
      .exec();
    return row ? this.toPeriod(row) : null;
  }

  async markProcessed(id: string): Promise<void> {
    await this.periods.updateOne({ _id: id, status: 'processing' }, { status: 'processed' }).exec();
  }

  async release(id: string): Promise<PayPeriodRecord | null> {
    await this.payslips.deleteMany({ payPeriodId: id }).exec();
    const row = await this.periods
      .findOneAndUpdate({ _id: id, status: 'processing' }, { status: 'open' }, { new: true })
      .lean<PeriodRow>()
      .exec();
    return row ? this.toPeriod(row) : null;
  }

  async savePayslips(payPeriodId: string, drafts: PayslipDraft[]): Promise<PayslipRecord[]> {
    await this.payslips.deleteMany({ payPeriodId }).exec();
    if (drafts.length === 0) return [];
    const created = await this.payslips.insertMany(drafts.map((draft) => ({ ...draft, payPeriodId })));
    return created.map((row) => this.toPayslip(row));
  }

  async listPayslips(payPeriodId: string): Promise<PayslipRecord[]> {
    const rows = await this.payslips.find({ payPeriodId }).sort({ employeeId: 1 }).lean<PayslipRow[]>().exec();
    return rows.map((row) => this.toPayslip(row));
  }

  private toPeriod(row: { _id: unknown; startDate: string; endDate: string; status: PayPeriodStatus }): PayPeriodRecord {
    return {
      id: String(row._id),
      startDate: row.startDate,
      endDate: row.endDate,
      status: row.status,
    };
  }

  private toPayslip(row: {
    _id: unknown;
    payPeriodId: unknown;
    employeeId: unknown;
    earnings: PayslipDraft['earnings'];
    deductions: PayslipDraft['deductions'];
    gross: number;
    deductionsTotal: number;
    net: number;
    scheduledDays: number;
    payableDays: number;
    minutesWorked: number;
    currency: string;
  }): PayslipRecord {
    return {
      id: String(row._id),
      payPeriodId: String(row.payPeriodId),
      employeeId: String(row.employeeId),
      earnings: row.earnings,
      deductions: row.deductions,
      gross: row.gross,
      deductionsTotal: row.deductionsTotal,
      net: row.net,
      scheduledDays: row.scheduledDays,
      payableDays: row.payableDays,
      minutesWorked: row.minutesWorked,
      currency: row.currency,
    };
  }
}
