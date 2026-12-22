import mongoose from 'mongoose';
import Attendance from '../models/Attendance.js';
import Transaction from '../models/Transaction.js';
import Labourer from '../models/Labourer.js';
import { roundCurrency } from '../utils/currency.js';
import { getTodayDateString } from '../utils/dateUtils.js';

/**
 * Core Wage Calculation Engine.
 * Central single-source-of-truth for all wage, attendance, and financial calculations.
 */

/**
 * Calculates earnings, advances, payments, and balance for a single labourer.
 * Supports both all-time calculations and date-range calculations with opening/closing balances.
 */
export const calculateLabourerWageSummary = async (labourerId, options = {}) => {
  const { startDate, endDate } = options;
  const labObjectId = new mongoose.Types.ObjectId(labourerId);

  // 1. Calculate Opening Balance if startDate is provided
  let openingBalance = 0;
  let preEarnedWages = 0;
  let preAdvances = 0;
  let preWagePayments = 0;
  let preRefundCredits = 0;

  if (startDate) {
    // Attendance before startDate
    const preAttendance = await Attendance.aggregate([
      { $match: { labourerId: labObjectId, attendanceDate: { $lt: startDate } } },
      { $group: { _id: null, totalEarned: { $sum: '$earnedAmount' } } }
    ]);
    preEarnedWages = preAttendance.length > 0 ? preAttendance[0].totalEarned : 0;

    // Transactions before startDate
    const preTx = await Transaction.aggregate([
      { $match: { labourerId: labObjectId, transactionDate: { $lt: startDate } } },
      {
        $group: {
          _id: '$type',
          totalAmount: { $sum: '$amount' }
        }
      }
    ]);

    preTx.forEach((item) => {
      if (item._id === 'Advance') preAdvances = item.totalAmount;
      else if (item._id === 'Wage Payment') preWagePayments = item.totalAmount;
      else if (item._id === 'Refund/Credit') preRefundCredits = item.totalAmount;
    });

    openingBalance = roundCurrency(
      preEarnedWages + preRefundCredits - preAdvances - preWagePayments
    );
  }

  // 2. Build period match criteria
  const attendanceMatch = { labourerId: labObjectId };
  const transactionMatch = { labourerId: labObjectId };

  if (startDate && endDate) {
    attendanceMatch.attendanceDate = { $gte: startDate, $lte: endDate };
    transactionMatch.transactionDate = { $gte: startDate, $lte: endDate };
  } else if (startDate) {
    attendanceMatch.attendanceDate = { $gte: startDate };
    transactionMatch.transactionDate = { $gte: startDate };
  } else if (endDate) {
    attendanceMatch.attendanceDate = { $lte: endDate };
    transactionMatch.transactionDate = { $lte: endDate };
  }

  // 3. Aggregate Attendance in the period
  const attendanceStats = await Attendance.aggregate([
    { $match: attendanceMatch },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalPayableDays: { $sum: '$payableDays' },
        totalEarned: { $sum: '$earnedAmount' }
      }
    }
  ]);

  let fullDays = 0;
  let halfDays = 0;
  let absentDays = 0;
  let periodPayableDays = 0;
  let periodEarnedWages = 0;

  attendanceStats.forEach((stat) => {
    if (stat._id === 'Present') fullDays = stat.count;
    else if (stat._id === 'Half Day') halfDays = stat.count;
    else if (stat._id === 'Absent') absentDays = stat.count;

    periodPayableDays += stat.totalPayableDays;
    periodEarnedWages += stat.totalEarned;
  });

  periodPayableDays = roundCurrency(periodPayableDays);
  periodEarnedWages = roundCurrency(periodEarnedWages);

  // 4. Aggregate Transactions in the period
  const transactionStats = await Transaction.aggregate([
    { $match: transactionMatch },
    {
      $group: {
        _id: '$type',
        totalAmount: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    }
  ]);

  let periodAdvances = 0;
  let periodWagePayments = 0;
  let periodRefundCredits = 0;

  transactionStats.forEach((stat) => {
    if (stat._id === 'Advance') periodAdvances = stat.totalAmount;
    else if (stat._id === 'Wage Payment') periodWagePayments = stat.totalAmount;
    else if (stat._id === 'Refund/Credit') periodRefundCredits = stat.totalAmount;
  });

  periodAdvances = roundCurrency(periodAdvances);
  periodWagePayments = roundCurrency(periodWagePayments);
  periodRefundCredits = roundCurrency(periodRefundCredits);

  // 5. Calculate Net Period Change and Closing Balance
  const periodNetChange = roundCurrency(
    periodEarnedWages + periodRefundCredits - periodAdvances - periodWagePayments
  );

  const closingBalance = roundCurrency(openingBalance + periodNetChange);

  // Positive = Manager owes labourer; Negative = Overpayment by manager
  const netPayable = closingBalance > 0 ? closingBalance : 0;
  const excessPaid = closingBalance < 0 ? Math.abs(closingBalance) : 0;

  return {
    labourerId: labourerId.toString(),
    period: {
      startDate: startDate || null,
      endDate: endDate || null
    },
    openingBalance: roundCurrency(openingBalance),
    attendance: {
      fullDays,
      halfDays,
      absentDays,
      totalAttendanceDays: fullDays + halfDays + absentDays,
      payableDays: periodPayableDays,
      earnedWages: periodEarnedWages
    },
    transactions: {
      advances: periodAdvances,
      wagePayments: periodWagePayments,
      refundCredits: periodRefundCredits,
      totalPaidOut: roundCurrency(periodAdvances + periodWagePayments)
    },
    periodNetChange,
    closingBalance,
    netPayable,
    excessPaid
  };
};

/**
 * Builds a chronological ledger of all earnings and transactions for a labourer.
 * Guarantees that the running balance seamlessly starts with openingBalance and finishes at closingBalance.
 */
export const getLabourerLedger = async (labourerId, options = {}) => {
  const { startDate, endDate } = options;
  const summary = await calculateLabourerWageSummary(labourerId, { startDate, endDate });

  const labObjectId = new mongoose.Types.ObjectId(labourerId);

  // Fetch Attendance records in the period
  const attendanceMatch = { labourerId: labObjectId };
  const transactionMatch = { labourerId: labObjectId };

  if (startDate && endDate) {
    attendanceMatch.attendanceDate = { $gte: startDate, $lte: endDate };
    transactionMatch.transactionDate = { $gte: startDate, $lte: endDate };
  } else if (startDate) {
    attendanceMatch.attendanceDate = { $gte: startDate };
    transactionMatch.transactionDate = { $gte: startDate };
  } else if (endDate) {
    attendanceMatch.attendanceDate = { $lte: endDate };
    transactionMatch.transactionDate = { $lte: endDate };
  }

  const attendanceRecords = await Attendance.find(attendanceMatch).sort({ attendanceDate: 1 }).lean();
  const transactionRecords = await Transaction.find(transactionMatch).sort({ transactionDate: 1, createdAt: 1 }).lean();

  // Map into ledger entries
  const entries = [];

  // Attendance entries
  for (const att of attendanceRecords) {
    entries.push({
      id: att._id.toString(),
      date: att.attendanceDate,
      sortTime: att.createdAt ? new Date(att.createdAt).getTime() : 0,
      category: 'Attendance',
      type: `Attendance: ${att.status}`,
      status: att.status,
      payableDays: att.payableDays,
      rate: att.wageSnapshot,
      credit: att.earnedAmount, // Credit to labourer (increases balance owed)
      debit: 0,
      remarks: att.remarks || ''
    });
  }

  // Transaction entries
  for (const tx of transactionRecords) {
    let credit = 0;
    let debit = 0;

    if (tx.type === 'Refund/Credit') {
      credit = tx.amount; // Credit to labourer
    } else {
      // Advance or Wage Payment is money given to labourer, so debit from their owed wage balance
      debit = tx.amount;
    }

    entries.push({
      id: tx._id.toString(),
      date: tx.transactionDate,
      sortTime: tx.createdAt ? new Date(tx.createdAt).getTime() : 0,
      category: 'Transaction',
      type: tx.type,
      paymentMethod: tx.paymentMethod,
      referenceNumber: tx.referenceNumber || '',
      credit,
      debit,
      remarks: tx.remarks || ''
    });
  }

  // Sort chronologically by date, with stable secondary sort (Attendance first, then by sortTime)
  entries.sort((a, b) => {
    if (a.date !== b.date) {
      return a.date.localeCompare(b.date);
    }
    if (a.category !== b.category) {
      return a.category === 'Attendance' ? -1 : 1;
    }
    return a.sortTime - b.sortTime;
  });

  // Compute running balance
  let running = summary.openingBalance;
  const ledgerRows = entries.map((entry) => {
    running = roundCurrency(running + entry.credit - entry.debit);
    return {
      ...entry,
      runningBalance: running
    };
  });

  return {
    labourerId: labourerId.toString(),
    openingBalance: summary.openingBalance,
    closingBalance: summary.closingBalance,
    summary,
    entries: ledgerRows
  };
};

/**
 * Calculates aggregate dashboard stats for today and the selected period.
 */
export const getSystemDashboardStats = async (options = {}) => {
  const today = getTodayDateString();
  const { startDate = today, endDate = today } = options;

  // Active vs Archived Labourers
  const activeCount = await Labourer.countDocuments({ status: 'Active' });
  const archivedCount = await Labourer.countDocuments({ status: 'Archived' });

  // Today's Attendance breakdown
  const todayStats = await Attendance.aggregate([
    { $match: { attendanceDate: today } },
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);

  let presentToday = 0;
  let absentToday = 0;
  let halfDayToday = 0;

  todayStats.forEach((s) => {
    if (s._id === 'Present') presentToday = s.count;
    else if (s._id === 'Absent') absentToday = s.count;
    else if (s._id === 'Half Day') halfDayToday = s.count;
  });

  // Selected period attendance
  const periodAttendance = await Attendance.aggregate([
    { $match: { attendanceDate: { $gte: startDate, $lte: endDate } } },
    {
      $group: {
        _id: null,
        totalPayableDays: { $sum: '$payableDays' },
        totalEarned: { $sum: '$earnedAmount' }
      }
    }
  ]);

  const periodPayableDays = periodAttendance.length > 0 ? roundCurrency(periodAttendance[0].totalPayableDays) : 0;
  const periodEarnedWages = periodAttendance.length > 0 ? roundCurrency(periodAttendance[0].totalEarned) : 0;

  // Selected period transactions
  const periodTransactions = await Transaction.aggregate([
    { $match: { transactionDate: { $gte: startDate, $lte: endDate } } },
    {
      $group: {
        _id: '$type',
        totalAmount: { $sum: '$amount' }
      }
    }
  ]);

  let periodAdvances = 0;
  let periodWagePayments = 0;

  periodTransactions.forEach((tx) => {
    if (tx._id === 'Advance') periodAdvances = roundCurrency(tx.totalAmount);
    else if (tx._id === 'Wage Payment') periodWagePayments = roundCurrency(tx.totalAmount);
  });

  // All-time outstanding & excess across all labourers
  // We compute total all-time earned per labourer vs total all-time advances/payments/credits
  const allEarned = await Attendance.aggregate([
    { $group: { _id: '$labourerId', totalEarned: { $sum: '$earnedAmount' } } }
  ]);

  const allTx = await Transaction.aggregate([
    {
      $group: {
        _id: { labourerId: '$labourerId', type: '$type' },
        totalAmount: { $sum: '$amount' }
      }
    }
  ]);

  const labourerBalances = {};
  allEarned.forEach((e) => {
    const id = e._id.toString();
    labourerBalances[id] = (labourerBalances[id] || 0) + e.totalEarned;
  });

  allTx.forEach((tx) => {
    const id = tx._id.labourerId.toString();
    const type = tx._id.type;
    if (type === 'Refund/Credit') {
      labourerBalances[id] = (labourerBalances[id] || 0) + tx.totalAmount;
    } else {
      labourerBalances[id] = (labourerBalances[id] || 0) - tx.totalAmount;
    }
  });

  let totalOutstanding = 0;
  let totalExcessPaid = 0;

  for (const id in labourerBalances) {
    const bal = roundCurrency(labourerBalances[id]);
    if (bal > 0) {
      totalOutstanding += bal;
    } else if (bal < 0) {
      totalExcessPaid += Math.abs(bal);
    }
  }

  totalOutstanding = roundCurrency(totalOutstanding);
  totalExcessPaid = roundCurrency(totalExcessPaid);

  // Daily attendance chart data for the period (or last 7-14 days)
  const chartAttendance = await Attendance.aggregate([
    { $match: { attendanceDate: { $gte: startDate, $lte: endDate } } },
    {
      $group: {
        _id: { date: '$attendanceDate', status: '$status' },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id.date': 1 } }
  ]);

  const chartAttendanceMap = {};
  chartAttendance.forEach((item) => {
    const date = item._id.date;
    if (!chartAttendanceMap[date]) {
      chartAttendanceMap[date] = { date, present: 0, absent: 0, halfDay: 0 };
    }
    if (item._id.status === 'Present') chartAttendanceMap[date].present = item.count;
    else if (item._id.status === 'Absent') chartAttendanceMap[date].absent = item.count;
    else if (item._id.status === 'Half Day') chartAttendanceMap[date].halfDay = item.count;
  });

  // Daily financial chart data (earned vs paid)
  const chartEarned = await Attendance.aggregate([
    { $match: { attendanceDate: { $gte: startDate, $lte: endDate } } },
    {
      $group: {
        _id: '$attendanceDate',
        totalEarned: { $sum: '$earnedAmount' }
      }
    }
  ]);

  const chartPaid = await Transaction.aggregate([
    {
      $match: {
        transactionDate: { $gte: startDate, $lte: endDate },
        type: { $in: ['Advance', 'Wage Payment'] }
      }
    },
    {
      $group: {
        _id: '$transactionDate',
        totalPaid: { $sum: '$amount' }
      }
    }
  ]);

  const chartFinancialMap = {};
  chartEarned.forEach((e) => {
    chartFinancialMap[e._id] = {
      date: e._id,
      earned: roundCurrency(e.totalEarned),
      paid: 0
    };
  });

  chartPaid.forEach((p) => {
    if (!chartFinancialMap[p._id]) {
      chartFinancialMap[p._id] = { date: p._id, earned: 0, paid: 0 };
    }
    chartFinancialMap[p._id].paid = roundCurrency(p.totalPaid);
  });

  return {
    period: { startDate, endDate },
    labourers: {
      active: activeCount,
      archived: archivedCount,
      total: activeCount + archivedCount
    },
    today: {
      date: today,
      present: presentToday,
      absent: absentToday,
      halfDay: halfDayToday,
      totalMarked: presentToday + absentToday + halfDayToday
    },
    periodSummary: {
      payableDays: periodPayableDays,
      earnedWages: periodEarnedWages,
      advances: periodAdvances,
      wagePayments: periodWagePayments,
      totalPaidOut: roundCurrency(periodAdvances + periodWagePayments)
    },
    systemTotals: {
      outstandingWages: totalOutstanding,
      excessPaidWages: totalExcessPaid
    },
    charts: {
      attendanceTrend: Object.values(chartAttendanceMap).sort((a, b) => a.date.localeCompare(b.date)),
      financialTrend: Object.values(chartFinancialMap).sort((a, b) => a.date.localeCompare(b.date))
    }
  };
};

/**
 * Checks if a labourer can be safely deleted or if they must be archived.
 */
export const checkLabourerSafeDeletion = async (labourerId) => {
  const labObjectId = new mongoose.Types.ObjectId(labourerId);
  const attendanceCount = await Attendance.countDocuments({ labourerId: labObjectId });
  const transactionCount = await Transaction.countDocuments({ labourerId: labObjectId });

  const summary = await calculateLabourerWageSummary(labourerId);

  const hasDependentRecords = attendanceCount > 0 || transactionCount > 0;

  return {
    canPermanentlyDelete: !hasDependentRecords,
    hasDependentRecords,
    attendanceCount,
    transactionCount,
    currentBalance: summary.closingBalance,
    netPayable: summary.netPayable,
    excessPaid: summary.excessPaid,
    recommendedAction: hasDependentRecords ? 'Archive' : 'Delete'
  };
};
