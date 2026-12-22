import Attendance from '../models/Attendance.js';
import Labourer from '../models/Labourer.js';
import Transaction from '../models/Transaction.js';
import { getTodayDateString, isValidDateString } from '../utils/dateUtils.js';
import { roundCurrency } from '../utils/currency.js';

/**
 * @route   POST /api/attendance/bulk
 * @desc    Record or update bulk daily attendance for multiple labourers
 * @access  Private
 */
export const markDailyBulkAttendance = async (req, res, next) => {
  try {
    const { attendanceDate, records } = req.body;

    if (!isValidDateString(attendanceDate)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attendance date format (must be YYYY-MM-DD).'
      });
    }

    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Records array is required and must not be empty.'
      });
    }

    // Fetch default wages for labourers that don't specify wageSnapshot
    const labourerIds = records.map((r) => r.labourerId);
    const labourers = await Labourer.find({ _id: { $in: labourerIds } }).select('_id defaultDailyWage name status');
    const labourerMap = {};
    labourers.forEach((l) => {
      labourerMap[l._id.toString()] = l;
    });

    const savedRecords = [];
    let totalEarned = 0;
    let presentCount = 0;
    let halfDayCount = 0;
    let absentCount = 0;

    for (const record of records) {
      const { labourerId, status, remarks } = record;
      const labourer = labourerMap[labourerId];

      if (!labourer) {
        continue;
      }

      const wageSnapshot = record.wageSnapshot !== undefined && record.wageSnapshot !== null && record.wageSnapshot !== ''
        ? Number(record.wageSnapshot)
        : labourer.defaultDailyWage;

      // Find existing or create new attendance instance
      let att = await Attendance.findOne({ labourerId, attendanceDate });

      if (att) {
        att.status = status;
        att.wageSnapshot = wageSnapshot;
        att.remarks = remarks !== undefined ? remarks.trim() : att.remarks;
        att.updatedBy = req.user._id;
      } else {
        att = new Attendance({
          labourerId,
          attendanceDate,
          status,
          wageSnapshot,
          remarks: remarks ? remarks.trim() : '',
          createdBy: req.user._id,
          updatedBy: req.user._id
        });
      }

      await att.save();
      savedRecords.push(att);

      totalEarned += att.earnedAmount;
      if (status === 'Present') presentCount++;
      else if (status === 'Half Day') halfDayCount++;
      else if (status === 'Absent') absentCount++;
    }

    res.json({
      success: true,
      message: `Successfully processed attendance for ${savedRecords.length} worker(s) on ${attendanceDate}.`,
      data: {
        attendanceDate,
        totalProcessed: savedRecords.length,
        presentCount,
        halfDayCount,
        absentCount,
        totalEarnedForDate: roundCurrency(totalEarned),
        records: savedRecords
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/attendance/date/:date
 * @desc    Get attendance status for all active labourers for a specific date
 * @access  Private
 */
export const getAttendanceByDate = async (req, res, next) => {
  try {
    const targetDate = req.params.date || getTodayDateString();

    if (!isValidDateString(targetDate)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format (must be YYYY-MM-DD).'
      });
    }

    // Fetch all active labourers
    const labourers = await Labourer.find({ status: 'Active' })
      .sort({ name: 1 })
      .lean();

    // Fetch existing attendance records for this date
    const attendanceRecords = await Attendance.find({ attendanceDate: targetDate }).lean();

    const attendanceMap = {};
    attendanceRecords.forEach((att) => {
      attendanceMap[att.labourerId.toString()] = att;
    });

    let presentCount = 0;
    let halfDayCount = 0;
    let absentCount = 0;
    let unmarkedCount = 0;
    let totalEarnedOnDate = 0;

    const roster = labourers.map((lab) => {
      const att = attendanceMap[lab._id.toString()];
      if (att) {
        if (att.status === 'Present') presentCount++;
        else if (att.status === 'Half Day') halfDayCount++;
        else if (att.status === 'Absent') absentCount++;
        totalEarnedOnDate += att.earnedAmount;

        return {
          labourerId: lab._id,
          code: lab.labourerId,
          name: lab.name,
          defaultDailyWage: lab.defaultDailyWage,
          attendanceId: att._id,
          status: att.status,
          payableDays: att.payableDays,
          wageSnapshot: att.wageSnapshot,
          earnedAmount: att.earnedAmount,
          remarks: att.remarks || '',
          isMarked: true
        };
      } else {
        unmarkedCount++;
        return {
          labourerId: lab._id,
          code: lab.labourerId,
          name: lab.name,
          defaultDailyWage: lab.defaultDailyWage,
          attendanceId: null,
          status: 'Unmarked',
          payableDays: 0,
          wageSnapshot: lab.defaultDailyWage,
          earnedAmount: 0,
          remarks: '',
          isMarked: false
        };
      }
    });

    res.json({
      success: true,
      data: {
        date: targetDate,
        metrics: {
          totalLabourers: labourers.length,
          markedCount: labourers.length - unmarkedCount,
          unmarkedCount,
          presentCount,
          halfDayCount,
          absentCount,
          totalEarnedOnDate: roundCurrency(totalEarnedOnDate)
        },
        roster
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/attendance/history
 * @desc    Get attendance records with filtering, date range, and pagination
 * @access  Private
 */
export const getAttendanceHistory = async (req, res, next) => {
  try {
    const {
      labourerId,
      startDate,
      endDate,
      status,
      page = 1,
      limit = 50
    } = req.query;

    const filter = {};

    if (labourerId) {
      filter.labourerId = labourerId;
    }

    if (status) {
      filter.status = status;
    }

    if (startDate && endDate) {
      filter.attendanceDate = { $gte: startDate, $lte: endDate };
    } else if (startDate) {
      filter.attendanceDate = { $gte: startDate };
    } else if (endDate) {
      filter.attendanceDate = { $lte: endDate };
    }

    const records = await Attendance.find(filter)
      .populate('labourerId', 'name labourerId defaultDailyWage status')
      .populate('createdBy', 'name')
      .sort({ attendanceDate: -1, createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .lean();

    const totalCount = await Attendance.countDocuments(filter);

    // Enrich each attendance record with money taken (Advances & Wage Payments) on the same date
    let enrichedRecords = records;
    if (records.length > 0) {
      const uniqueLabourerIdMap = new Map();
      const uniqueDatesSet = new Set();

      records.forEach((r) => {
        const lid = r.labourerId?._id || r.labourerId;
        if (lid) {
          uniqueLabourerIdMap.set(lid.toString(), lid);
        }
        if (r.attendanceDate) {
          uniqueDatesSet.add(r.attendanceDate);
        }
      });

      const txSummary = await Transaction.aggregate([
        {
          $match: {
            labourerId: { $in: Array.from(uniqueLabourerIdMap.values()) },
            transactionDate: { $in: Array.from(uniqueDatesSet) },
            type: { $in: ['Advance', 'Wage Payment'] }
          }
        },
        {
          $group: {
            _id: { labourerId: '$labourerId', date: '$transactionDate' },
            totalAmount: { $sum: '$amount' },
            advanceAmount: {
              $sum: { $cond: [{ $eq: ['$type', 'Advance'] }, '$amount', 0] }
            },
            wagePaymentAmount: {
              $sum: { $cond: [{ $eq: ['$type', 'Wage Payment'] }, '$amount', 0] }
            },
            details: {
              $push: {
                type: '$type',
                amount: '$amount',
                paymentMethod: '$paymentMethod',
                remarks: '$remarks'
              }
            }
          }
        }
      ]);

      const txMap = {};
      txSummary.forEach((item) => {
        const key = `${item._id.labourerId.toString()}_${item._id.date}`;
        txMap[key] = item;
      });

      enrichedRecords = records.map((r) => {
        const lid = r.labourerId?._id || r.labourerId;
        const tx = lid ? txMap[`${lid.toString()}_${r.attendanceDate}`] : null;
        return {
          ...r,
          moneyTaken: tx ? roundCurrency(tx.totalAmount) : 0,
          advanceTaken: tx ? roundCurrency(tx.advanceAmount) : 0,
          wagePaid: tx ? roundCurrency(tx.wagePaymentAmount) : 0,
          moneyTakenDetails: tx ? tx.details : []
        };
      });
    }

    res.json({
      success: true,
      data: enrichedRecords,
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
 * @route   PUT /api/attendance/:id
 * @desc    Update single attendance record
 * @access  Private
 */
export const updateSingleAttendance = async (req, res, next) => {
  try {
    const att = await Attendance.findById(req.params.id);
    if (!att) {
      return res.status(404).json({
        success: false,
        message: 'Attendance record not found.'
      });
    }

    const { status, wageSnapshot, remarks } = req.body;

    if (status) att.status = status;
    if (wageSnapshot !== undefined) att.wageSnapshot = Number(wageSnapshot);
    if (remarks !== undefined) att.remarks = remarks.trim();
    att.updatedBy = req.user._id;

    await att.save();

    res.json({
      success: true,
      message: 'Attendance record updated successfully',
      data: att
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/attendance/:id
 * @desc    Delete single attendance record
 * @access  Private
 */
export const deleteAttendance = async (req, res, next) => {
  try {
    const att = await Attendance.findById(req.params.id);
    if (!att) {
      return res.status(404).json({
        success: false,
        message: 'Attendance record not found.'
      });
    }

    await Attendance.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Attendance record deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
