import Labourer from '../models/Labourer.js';
import Attendance from '../models/Attendance.js';
import Transaction from '../models/Transaction.js';
import {
  calculateLabourerWageSummary,
  checkLabourerSafeDeletion
} from '../services/wageCalculationService.js';
import { roundCurrency } from '../utils/currency.js';

/**
 * @route   GET /api/labourers
 * @desc    Get all labourers with search, filter, sorting, and balance summary
 * @access  Private
 */
export const getLabourers = async (req, res, next) => {
  try {
    const {
      search = '',
      status = 'Active',
      sortBy = 'name',
      order = 'asc',
      page = 1,
      limit = 100
    } = req.query;

    const filter = {};

    // Filter by status (Active, Archived, All)
    if (status && status !== 'All') {
      filter.status = status;
    }

    // Text search by name or labourerId
    if (search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: searchRegex },
        { labourerId: searchRegex },
        { address: searchRegex }
      ];
    }

    const sortOrder = order === 'desc' ? -1 : 1;
    const sortField = ['name', 'labourerId', 'defaultDailyWage', 'createdAt', 'joiningDate'].includes(sortBy)
      ? sortBy
      : 'name';

    const labourers = await Labourer.find(filter)
      .sort({ [sortField]: sortOrder })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .lean();

    const totalCount = await Labourer.countDocuments(filter);

    // Compute live wage balances for each labourer in batch
    const labourerIds = labourers.map((l) => l._id);

    const [attendanceTotals, transactionTotals] = await Promise.all([
      Attendance.aggregate([
        { $match: { labourerId: { $in: labourerIds } } },
        {
          $group: {
            _id: '$labourerId',
            totalEarned: { $sum: '$earnedAmount' },
            daysWorked: { $sum: '$payableDays' },
            attendanceCount: { $sum: 1 }
          }
        }
      ]),
      Transaction.aggregate([
        { $match: { labourerId: { $in: labourerIds } } },
        {
          $group: {
            _id: { labourerId: '$labourerId', type: '$type' },
            totalAmount: { $sum: '$amount' }
          }
        }
      ])
    ]);

    const earnedMap = {};
    attendanceTotals.forEach((a) => {
      earnedMap[a._id.toString()] = {
        totalEarned: roundCurrency(a.totalEarned),
        daysWorked: roundCurrency(a.daysWorked),
        attendanceCount: a.attendanceCount
      };
    });

    const txMap = {};
    transactionTotals.forEach((t) => {
      const lid = t._id.labourerId.toString();
      if (!txMap[lid]) {
        txMap[lid] = { advances: 0, wagePayments: 0, refundCredits: 0 };
      }
      if (t._id.type === 'Advance') txMap[lid].advances = roundCurrency(t.totalAmount);
      else if (t._id.type === 'Wage Payment') txMap[lid].wagePayments = roundCurrency(t.totalAmount);
      else if (t._id.type === 'Refund/Credit') txMap[lid].refundCredits = roundCurrency(t.totalAmount);
    });

    const enrichedLabourers = labourers.map((lab) => {
      const lid = lab._id.toString();
      const earnedInfo = earnedMap[lid] || { totalEarned: 0, daysWorked: 0, attendanceCount: 0 };
      const txInfo = txMap[lid] || { advances: 0, wagePayments: 0, refundCredits: 0 };

      const netBalance = roundCurrency(
        earnedInfo.totalEarned + txInfo.refundCredits - txInfo.advances - txInfo.wagePayments
      );

      return {
        ...lab,
        totalEarned: earnedInfo.totalEarned,
        totalPayableDays: earnedInfo.daysWorked,
        totalAdvances: txInfo.advances,
        totalWagePayments: txInfo.wagePayments,
        closingBalance: netBalance,
        netPayable: netBalance > 0 ? netBalance : 0,
        excessPaid: netBalance < 0 ? Math.abs(netBalance) : 0
      };
    });

    res.json({
      success: true,
      data: enrichedLabourers,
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
 * @route   GET /api/labourers/:id
 * @desc    Get single labourer by ID with comprehensive wage balance & stats
 * @access  Private
 */
export const getLabourerById = async (req, res, next) => {
  try {
    const labourer = await Labourer.findById(req.params.id);
    if (!labourer) {
      return res.status(404).json({
        success: false,
        message: 'Labourer not found.'
      });
    }

    const wageSummary = await calculateLabourerWageSummary(labourer._id);
    const deletionCheck = await checkLabourerSafeDeletion(labourer._id);

    res.json({
      success: true,
      data: {
        ...labourer.toJSON(),
        wageSummary,
        deletionCheck
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/labourers
 * @desc    Create a new labourer
 * @access  Private
 */
export const createLabourer = async (req, res, next) => {
  try {
    const { name, joiningDate, defaultDailyWage, address, remarks } = req.body;

    const labourer = new Labourer({
      name: name.trim(),
      joiningDate,
      defaultDailyWage: Number(defaultDailyWage),
      address: address ? address.trim() : '',
      remarks: remarks ? remarks.trim() : '',
      status: 'Active'
    });

    await labourer.save();

    res.status(201).json({
      success: true,
      message: 'Labourer profile registered successfully',
      data: labourer
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/labourers/:id
 * @desc    Update labourer details
 * @access  Private
 */
export const updateLabourer = async (req, res, next) => {
  try {
    const labourer = await Labourer.findById(req.params.id);
    if (!labourer) {
      return res.status(404).json({
        success: false,
        message: 'Labourer not found.'
      });
    }

    const { name, joiningDate, defaultDailyWage, address, remarks } = req.body;

    if (name !== undefined) labourer.name = name.trim();
    if (joiningDate !== undefined) labourer.joiningDate = joiningDate;
    if (defaultDailyWage !== undefined) labourer.defaultDailyWage = Number(defaultDailyWage);
    if (address !== undefined) labourer.address = address.trim();
    if (remarks !== undefined) labourer.remarks = remarks.trim();

    await labourer.save();

    res.json({
      success: true,
      message: 'Labourer updated successfully',
      data: labourer
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/labourers/:id/archive
 * @desc    Archive a labourer (soft deletion / preservation of financial history)
 * @access  Private
 */
export const archiveLabourer = async (req, res, next) => {
  try {
    const labourer = await Labourer.findById(req.params.id);
    if (!labourer) {
      return res.status(404).json({
        success: false,
        message: 'Labourer not found.'
      });
    }

    labourer.status = 'Archived';
    labourer.archivedAt = new Date();
    labourer.archivedBy = req.user._id;

    await labourer.save();

    res.json({
      success: true,
      message: `${labourer.name} (${labourer.labourerId}) archived successfully`,
      data: labourer
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/labourers/:id/restore
 * @desc    Restore an archived labourer to Active status
 * @access  Private
 */
export const restoreLabourer = async (req, res, next) => {
  try {
    const labourer = await Labourer.findById(req.params.id);
    if (!labourer) {
      return res.status(404).json({
        success: false,
        message: 'Labourer not found.'
      });
    }

    labourer.status = 'Active';
    labourer.archivedAt = null;
    labourer.archivedBy = null;

    await labourer.save();

    res.json({
      success: true,
      message: `${labourer.name} (${labourer.labourerId}) restored to Active status`,
      data: labourer
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/labourers/:id/deletion-check
 * @desc    Check whether labourer has dependent attendance or transaction records
 * @access  Private
 */
export const checkDeletionStatus = async (req, res, next) => {
  try {
    const labourer = await Labourer.findById(req.params.id);
    if (!labourer) {
      return res.status(404).json({
        success: false,
        message: 'Labourer not found.'
      });
    }

    const check = await checkLabourerSafeDeletion(labourer._id);

    res.json({
      success: true,
      data: check
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/labourers/:id
 * @desc    Permanently delete labourer ONLY if no dependent records exist
 * @access  Private
 */
export const deleteLabourer = async (req, res, next) => {
  try {
    const labourer = await Labourer.findById(req.params.id);
    if (!labourer) {
      return res.status(404).json({
        success: false,
        message: 'Labourer not found.'
      });
    }

    const check = await checkLabourerSafeDeletion(labourer._id);

    if (!check.canPermanentlyDelete) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete labourer because they have ${check.attendanceCount} attendance records and ${check.transactionCount} transactions. Archiving is recommended to maintain audit & ledger integrity.`,
        data: check
      });
    }

    await Labourer.findByIdAndDelete(labourer._id);

    res.json({
      success: true,
      message: `Labourer ${labourer.name} (${labourer.labourerId}) permanently deleted.`
    });
  } catch (error) {
    next(error);
  }
};
