import Labourer from '../models/Labourer.js';
import Transaction from '../models/Transaction.js';
import {
  getLabourerLedger,
  calculateLabourerWageSummary
} from '../services/wageCalculationService.js';
import { roundCurrency } from '../utils/currency.js';
import { getTodayDateString } from '../utils/dateUtils.js';

/**
 * @route   GET /api/ledger/labourer/:id
 * @desc    Get detailed chronological ledger/passbook for a single labourer
 * @access  Private
 */
export const getLabourerLedgerReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;

    const labourer = await Labourer.findById(id);
    if (!labourer) {
      return res.status(404).json({
        success: false,
        message: 'Labourer not found.'
      });
    }

    const ledgerData = await getLabourerLedger(id, { startDate, endDate });

    res.json({
      success: true,
      data: {
        labourer,
        ...ledgerData
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/ledger/payroll-summary
 * @desc    Get consolidated payroll summary sheet for all labourers for a pay period
 * @access  Private
 */
export const getPayrollSummaryReport = async (req, res, next) => {
  try {
    const { startDate, endDate, status = 'Active' } = req.query;

    const filter = {};
    if (status && status !== 'All') {
      filter.status = status;
    }

    const labourers = await Labourer.find(filter).sort({ name: 1 }).lean();

    const reportRows = [];
    const totals = {
      openingBalance: 0,
      fullDays: 0,
      halfDays: 0,
      absentDays: 0,
      payableDays: 0,
      earnedWages: 0,
      advances: 0,
      wagePayments: 0,
      refundCredits: 0,
      closingBalance: 0,
      netPayable: 0,
      excessPaid: 0
    };

    for (const lab of labourers) {
      const summary = await calculateLabourerWageSummary(lab._id, { startDate, endDate });

      totals.openingBalance += summary.openingBalance;
      totals.fullDays += summary.attendance.fullDays;
      totals.halfDays += summary.attendance.halfDays;
      totals.absentDays += summary.attendance.absentDays;
      totals.payableDays += summary.attendance.payableDays;
      totals.earnedWages += summary.attendance.earnedWages;
      totals.advances += summary.transactions.advances;
      totals.wagePayments += summary.transactions.wagePayments;
      totals.refundCredits += summary.transactions.refundCredits;
      totals.closingBalance += summary.closingBalance;
      totals.netPayable += summary.netPayable;
      totals.excessPaid += summary.excessPaid;

      reportRows.push({
        labourerId: lab._id,
        code: lab.labourerId,
        name: lab.name,
        defaultDailyWage: lab.defaultDailyWage,
        status: lab.status,
        openingBalance: summary.openingBalance,
        attendance: summary.attendance,
        transactions: summary.transactions,
        periodNetChange: summary.periodNetChange,
        closingBalance: summary.closingBalance,
        netPayable: summary.netPayable,
        excessPaid: summary.excessPaid
      });
    }

    // Round grand totals
    Object.keys(totals).forEach((key) => {
      totals[key] = roundCurrency(totals[key]);
    });

    res.json({
      success: true,
      data: {
        period: {
          startDate: startDate || 'All Time',
          endDate: endDate || 'All Time'
        },
        labourerCount: labourers.length,
        totals,
        rows: reportRows
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/ledger/settle/:id
 * @desc    Quick one-click settlement of outstanding balance for a labourer
 * @access  Private
 */
export const settleLabourerBalance = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      amount,
      paymentDate = getTodayDateString(),
      paymentMethod = 'Cash',
      referenceNumber = '',
      remarks = 'Wage settlement payout'
    } = req.body;

    const labourer = await Labourer.findById(id);
    if (!labourer) {
      return res.status(404).json({
        success: false,
        message: 'Labourer not found.'
      });
    }

    const summary = await calculateLabourerWageSummary(id);

    // If amount not explicitly given, settle the exact netPayable
    const settleAmount = amount !== undefined && amount !== null && amount !== ''
      ? roundCurrency(Number(amount))
      : summary.netPayable;

    if (settleAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: `No payable balance to settle for ${labourer.name}. Current balance is ₹${summary.closingBalance}.`
      });
    }

    const tx = new Transaction({
      labourerId: labourer._id,
      transactionDate: paymentDate,
      type: 'Wage Payment',
      amount: settleAmount,
      paymentMethod,
      referenceNumber: referenceNumber.trim(),
      remarks: remarks.trim(),
      createdBy: req.user._id,
      updatedBy: req.user._id
    });

    await tx.save();

    const updatedSummary = await calculateLabourerWageSummary(id);

    res.json({
      success: true,
      message: `Settlement payment of ₹${settleAmount} disbursed to ${labourer.name}.`,
      data: {
        transaction: tx,
        previousBalance: summary.closingBalance,
        newBalance: updatedSummary.closingBalance,
        netPayable: updatedSummary.netPayable
      }
    });
  } catch (error) {
    next(error);
  }
};
