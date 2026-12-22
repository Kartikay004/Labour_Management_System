import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import User from '../src/models/User.js';
import Labourer from '../src/models/Labourer.js';
import Attendance from '../src/models/Attendance.js';
import Transaction from '../src/models/Transaction.js';
import Counter from '../src/models/Counter.js';
import {
  calculateLabourerWageSummary,
  getLabourerLedger,
  checkLabourerSafeDeletion
} from '../src/services/wageCalculationService.js';
import { roundCurrency } from '../src/utils/currency.js';

let mongoServer;

describe('ShramikPro Wage Calculation & Ledger System Tests', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('should auto-generate sequential Labourer IDs (LAB-0001, LAB-0002)', async () => {
    const lab1 = new Labourer({
      name: 'Rohan Sharma',
      joiningDate: '2026-10-01',
      defaultDailyWage: 800
    });
    await lab1.save();

    const lab2 = new Labourer({
      name: 'Amit Patel',
      joiningDate: '2026-10-02',
      defaultDailyWage: 650
    });
    await lab2.save();

    assert.strictEqual(lab1.labourerId, 'LAB-0001');
    assert.strictEqual(lab2.labourerId, 'LAB-0002');
  });

  it('should accurately calculate payable days and earned amount for attendance', async () => {
    const lab = await Labourer.findOne({ labourerId: 'LAB-0001' });

    // Present (1.0 day * 800 = 800)
    const att1 = new Attendance({
      labourerId: lab._id,
      attendanceDate: '2026-10-01',
      status: 'Present',
      wageSnapshot: lab.defaultDailyWage
    });
    await att1.save();
    assert.strictEqual(att1.payableDays, 1.0);
    assert.strictEqual(att1.earnedAmount, 800);

    // Half Day (0.5 day * 800 = 400)
    const att2 = new Attendance({
      labourerId: lab._id,
      attendanceDate: '2026-10-02',
      status: 'Half Day',
      wageSnapshot: lab.defaultDailyWage
    });
    await att2.save();
    assert.strictEqual(att2.payableDays, 0.5);
    assert.strictEqual(att2.earnedAmount, 400);

    // Absent (0.0 day * 800 = 0)
    const att3 = new Attendance({
      labourerId: lab._id,
      attendanceDate: '2026-10-03',
      status: 'Absent',
      wageSnapshot: lab.defaultDailyWage
    });
    await att3.save();
    assert.strictEqual(att3.payableDays, 0.0);
    assert.strictEqual(att3.earnedAmount, 0);

    // Summary calculation
    const summary = await calculateLabourerWageSummary(lab._id);
    assert.strictEqual(summary.attendance.fullDays, 1);
    assert.strictEqual(summary.attendance.halfDays, 1);
    assert.strictEqual(summary.attendance.absentDays, 1);
    assert.strictEqual(summary.attendance.payableDays, 1.5);
    assert.strictEqual(summary.attendance.earnedWages, 1200);
    assert.strictEqual(summary.closingBalance, 1200);
    assert.strictEqual(summary.netPayable, 1200);
  });

  it('should accurately deduct advances and payments in wage summary', async () => {
    const lab = await Labourer.findOne({ labourerId: 'LAB-0001' });

    // Give Advance of 500
    const adv = new Transaction({
      labourerId: lab._id,
      transactionDate: '2026-10-02',
      type: 'Advance',
      amount: 500,
      paymentMethod: 'Cash'
    });
    await adv.save();

    // Summary: Earned 1200 - Advance 500 = 700 balance
    let summary = await calculateLabourerWageSummary(lab._id);
    assert.strictEqual(summary.transactions.advances, 500);
    assert.strictEqual(summary.closingBalance, 700);
    assert.strictEqual(summary.netPayable, 700);

    // Make Wage Payment of 400
    const pay = new Transaction({
      labourerId: lab._id,
      transactionDate: '2026-10-03',
      type: 'Wage Payment',
      amount: 400,
      paymentMethod: 'UPI'
    });
    await pay.save();

    // Summary: Earned 1200 - Advance 500 - Paid 400 = 300 balance
    summary = await calculateLabourerWageSummary(lab._id);
    assert.strictEqual(summary.transactions.wagePayments, 400);
    assert.strictEqual(summary.closingBalance, 300);
    assert.strictEqual(summary.netPayable, 300);
  });

  it('should maintain chronological passbook integrity and running balances', async () => {
    const lab = await Labourer.findOne({ labourerId: 'LAB-0001' });
    const ledger = await getLabourerLedger(lab._id);

    assert(Array.isArray(ledger.entries));
    assert(ledger.entries.length > 0);

    // Verify each running balance equals previous running balance + credit - debit
    let running = ledger.openingBalance;
    for (const entry of ledger.entries) {
      running = roundCurrency(running + entry.credit - entry.debit);
      assert.strictEqual(entry.runningBalance, running);
    }

    assert.strictEqual(ledger.closingBalance, running);
  });

  it('should prevent deletion of labourer with dependent records and suggest archiving', async () => {
    const lab = await Labourer.findOne({ labourerId: 'LAB-0001' });
    const check = await checkLabourerSafeDeletion(lab._id);

    assert.strictEqual(check.canPermanentlyDelete, false);
    assert.strictEqual(check.hasDependentRecords, true);
    assert.strictEqual(check.recommendedAction, 'Archive');

    // Fresh labourer with no records can be deleted
    const freshLab = new Labourer({
      name: 'Temporary Worker',
      joiningDate: '2026-10-10',
      defaultDailyWage: 500
    });
    await freshLab.save();

    const freshCheck = await checkLabourerSafeDeletion(freshLab._id);
    assert.strictEqual(freshCheck.canPermanentlyDelete, true);
    assert.strictEqual(freshCheck.hasDependentRecords, false);
    assert.strictEqual(freshCheck.recommendedAction, 'Delete');
  });
});
