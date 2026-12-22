import Labourer from '../models/Labourer.js';
import Attendance from '../models/Attendance.js';
import Transaction from '../models/Transaction.js';
import { calculateLabourerWageSummary, getLabourerLedger } from '../services/wageCalculationService.js';
import { getTodayDateString } from '../utils/dateUtils.js';

/**
 * Utility to escape and format CSV cell
 */
const escapeCSV = (value) => {
  if (value === null || value === undefined) return '""';
  const stringValue = String(value).replace(/"/g, '""');
  return `"${stringValue}"`;
};

/**
 * @route   GET /api/export/payroll
 * @desc    Export payroll summary to CSV
 * @access  Private
 */
export const exportPayrollCSV = async (req, res, next) => {
  try {
    const { startDate, endDate, status = 'Active' } = req.query;

    const filter = {};
    if (status && status !== 'All') {
      filter.status = status;
    }

    const labourers = await Labourer.find(filter).sort({ name: 1 }).lean();

    const headers = [
      'Labourer ID',
      'Name',
      'Status',
      'Daily Wage (INR)',
      'Opening Balance',
      'Full Days',
      'Half Days',
      'Absent Days',
      'Total Payable Days',
      'Wages Earned',
      'Advances Deducted',
      'Wage Payments',
      'Refund/Credits',
      'Net Closing Balance',
      'Net Payable'
    ];

    const rows = [headers.map(escapeCSV).join(',')];

    for (const lab of labourers) {
      const s = await calculateLabourerWageSummary(lab._id, { startDate, endDate });

      rows.push(
        [
          lab.labourerId,
          lab.name,
          lab.status,
          lab.defaultDailyWage,
          s.openingBalance,
          s.attendance.fullDays,
          s.attendance.halfDays,
          s.attendance.absentDays,
          s.attendance.payableDays,
          s.attendance.earnedWages,
          s.transactions.advances,
          s.transactions.wagePayments,
          s.transactions.refundCredits,
          s.closingBalance,
          s.netPayable
        ]
          .map(escapeCSV)
          .join(',')
      );
    }

    const filename = `Payroll_Report_${startDate || 'all'}_to_${endDate || 'all'}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(rows.join('\n'));
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/export/ledger/:id
 * @desc    Export individual worker passbook / ledger to CSV
 * @access  Private
 */
export const exportLabourerLedgerCSV = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;

    const labourer = await Labourer.findById(id);
    if (!labourer) {
      return res.status(404).json({ success: false, message: 'Labourer not found.' });
    }

    const ledger = await getLabourerLedger(id, { startDate, endDate });

    const headers = [
      'Date',
      'Category',
      'Type',
      'Details / Remarks',
      'Credit (Wages)',
      'Debit (Advances & Payments)',
      'Running Balance'
    ];

    const rows = [
      [`"Ledger Passbook: ${labourer.name} (${labourer.labourerId})"`],
      [`"Period: ${startDate || 'Start'} to ${endDate || 'End'}"`],
      [`"Opening Balance: ₹${ledger.openingBalance}"`],
      [],
      headers.map(escapeCSV).join(',')
    ];

    ledger.entries.forEach((e) => {
      rows.push(
        [
          e.date,
          e.category,
          e.type,
          e.remarks || e.paymentMethod || '-',
          e.credit > 0 ? e.credit : '',
          e.debit > 0 ? e.debit : '',
          e.runningBalance
        ]
          .map(escapeCSV)
          .join(',')
      );
    });

    rows.push([]);
    rows.push([`"Final Closing Balance: ₹${ledger.closingBalance}"`]);

    const filename = `Ledger_${labourer.labourerId}_${labourer.name.replace(/\s+/g, '_')}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(rows.join('\n'));
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/export/transactions
 * @desc    Export transactions list to CSV
 * @access  Private
 */
export const exportTransactionsCSV = async (req, res, next) => {
  try {
    const { type, startDate, endDate } = req.query;
    const filter = {};

    if (type && type !== 'All') filter.type = type;
    if (startDate && endDate) {
      filter.transactionDate = { $gte: startDate, $lte: endDate };
    }

    const transactions = await Transaction.find(filter)
      .populate('labourerId', 'name labourerId')
      .sort({ transactionDate: -1 })
      .lean();

    const headers = [
      'Transaction ID',
      'Date',
      'Labourer Code',
      'Labourer Name',
      'Type',
      'Amount (INR)',
      'Payment Method',
      'Reference No',
      'Remarks'
    ];

    const rows = [headers.map(escapeCSV).join(',')];

    transactions.forEach((tx) => {
      rows.push(
        [
          tx._id,
          tx.transactionDate,
          tx.labourerId?.labourerId || '-',
          tx.labourerId?.name || '-',
          tx.type,
          tx.amount,
          tx.paymentMethod,
          tx.referenceNumber || '',
          tx.remarks || ''
        ]
          .map(escapeCSV)
          .join(',')
      );
    });

    const filename = `Transactions_${startDate || 'all'}_to_${endDate || 'all'}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(rows.join('\n'));
  } catch (error) {
    next(error);
  }
};
