import Transaction from '../models/Transaction.js';
import Labourer from '../models/Labourer.js';
import { calculateLabourerWageSummary } from '../services/wageCalculationService.js';
import { roundCurrency } from '../utils/currency.js';
import { isValidDateString } from '../utils/dateUtils.js';

/**
 * @route   POST /api/transactions
 * @desc    Record a new transaction (Advance, Wage Payment, Refund/Credit)
 * @access  Private
 */
export const createTransaction = async (req, res, next) => {
  try {
    const {
      labourerId,
      transactionDate,
      type,
      amount,
      paymentMethod = 'Cash',
      referenceNumber = '',
      remarks = ''
    } = req.body;

    const labourer = await Labourer.findById(labourerId);
    if (!labourer) {
      return res.status(404).json({
        success: false,
        message: 'Labourer not found.'
      });
    }

    const transaction = new Transaction({
      labourerId,
      transactionDate,
      type,
      amount: roundCurrency(amount),
      paymentMethod,
      referenceNumber: referenceNumber.trim(),
      remarks: remarks.trim(),
      createdBy: req.user._id,
      updatedBy: req.user._id
    });

    await transaction.save();

    // Fetch updated wage summary for the labourer
    const updatedSummary = await calculateLabourerWageSummary(labourerId);

    res.status(201).json({
      success: true,
      message: `${type} of ₹${roundCurrency(amount)} recorded successfully.`,
      data: {
        transaction,
        updatedBalance: updatedSummary.closingBalance,
        netPayable: updatedSummary.netPayable,
        excessPaid: updatedSummary.excessPaid
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/transactions
 * @desc    Get transactions with multi-criteria filtering, search, and totals
 * @access  Private
 */
export const getTransactions = async (req, res, next) => {
  try {
    const {
      labourerId,
      type,
      paymentMethod,
      startDate,
      endDate,
      search,
      page = 1,
      limit = 50
    } = req.query;

    const filter = {};

    if (labourerId) {
      filter.labourerId = labourerId;
    }

    if (type && type !== 'All') {
      filter.type = type;
    }

    if (paymentMethod && paymentMethod !== 'All') {
      filter.paymentMethod = paymentMethod;
    }

    if (startDate && endDate) {
      filter.transactionDate = { $gte: startDate, $lte: endDate };
    } else if (startDate) {
      filter.transactionDate = { $gte: startDate };
    } else if (endDate) {
      filter.transactionDate = { $lte: endDate };
    }

    // Text search in referenceNumber or remarks
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { referenceNumber: searchRegex },
        { remarks: searchRegex }
      ];
    }

    const transactions = await Transaction.find(filter)
      .populate('labourerId', 'name labourerId defaultDailyWage status')
      .populate('createdBy', 'name')
      .sort({ transactionDate: -1, createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .lean();

    const totalCount = await Transaction.countDocuments(filter);

    // Compute aggregated sums for filtered results
    const aggregateSums = await Transaction.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$type',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    let totalAdvances = 0;
    let totalWagePayments = 0;
    let totalRefundCredits = 0;

    aggregateSums.forEach((s) => {
      if (s._id === 'Advance') totalAdvances = roundCurrency(s.totalAmount);
      else if (s._id === 'Wage Payment') totalWagePayments = roundCurrency(s.totalAmount);
      else if (s._id === 'Refund/Credit') totalRefundCredits = roundCurrency(s.totalAmount);
    });

    res.json({
      success: true,
      data: transactions,
      totals: {
        advances: totalAdvances,
        wagePayments: totalWagePayments,
        refundCredits: totalRefundCredits,
        netDisbursed: roundCurrency(totalAdvances + totalWagePayments - totalRefundCredits)
      },
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / Number(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/transactions/:id
 * @desc    Get single transaction by ID
 * @access  Private
 */
export const getTransactionById = async (req, res, next) => {
  try {
    const tx = await Transaction.findById(req.params.id)
      .populate('labourerId', 'name labourerId defaultDailyWage')
      .populate('createdBy', 'name');

    if (!tx) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found.'
      });
    }

    res.json({
      success: true,
      data: tx
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/transactions/:id
 * @desc    Update transaction
 * @access  Private
 */
export const updateTransaction = async (req, res, next) => {
  try {
    const tx = await Transaction.findById(req.params.id);
    if (!tx) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found.'
      });
    }

    const { transactionDate, type, amount, paymentMethod, referenceNumber, remarks } = req.body;

    if (transactionDate) {
      if (!isValidDateString(transactionDate)) {
        return res.status(400).json({ success: false, message: 'Invalid transaction date format.' });
      }
      tx.transactionDate = transactionDate;
    }
    if (type) tx.type = type;
    if (amount !== undefined) tx.amount = roundCurrency(amount);
    if (paymentMethod) tx.paymentMethod = paymentMethod;
    if (referenceNumber !== undefined) tx.referenceNumber = referenceNumber.trim();
    if (remarks !== undefined) tx.remarks = remarks.trim();
    tx.updatedBy = req.user._id;

    await tx.save();

    res.json({
      success: true,
      message: 'Transaction updated successfully',
      data: tx
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/transactions/:id
 * @desc    Delete transaction
 * @access  Private
 */
export const deleteTransaction = async (req, res, next) => {
  try {
    const tx = await Transaction.findById(req.params.id);
    if (!tx) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found.'
      });
    }

    const labourerId = tx.labourerId;
    await Transaction.findByIdAndDelete(req.params.id);

    const updatedSummary = await calculateLabourerWageSummary(labourerId);

    res.json({
      success: true,
      message: 'Transaction deleted successfully',
      data: {
        updatedBalance: updatedSummary.closingBalance,
        netPayable: updatedSummary.netPayable
      }
    });
  } catch (error) {
    next(error);
  }
};
