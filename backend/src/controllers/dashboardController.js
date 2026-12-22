import { getSystemDashboardStats } from '../services/wageCalculationService.js';
import Transaction from '../models/Transaction.js';
import Attendance from '../models/Attendance.js';
import { getTodayDateString, getDateRangePresets } from '../utils/dateUtils.js';

/**
 * @route   GET /api/dashboard
 * @desc    Get dashboard metrics, today's attendance stats, financial summary, and charts
 * @access  Private
 */
export const getDashboard = async (req, res, next) => {
  try {
    const presets = getDateRangePresets();
    const today = getTodayDateString();

    const startDate = req.query.startDate || presets.thisMonth.start;
    const endDate = req.query.endDate || today;

    const stats = await getSystemDashboardStats({ startDate, endDate });

    // Fetch recent transactions (last 6)
    const recentTransactions = await Transaction.find()
      .populate('labourerId', 'name labourerId defaultDailyWage')
      .populate('createdBy', 'name')
      .sort({ transactionDate: -1, createdAt: -1 })
      .limit(6)
      .lean();

    // Fetch recent attendance marks (today's marks)
    const todayAttendance = await Attendance.find({ attendanceDate: today })
      .populate('labourerId', 'name labourerId defaultDailyWage')
      .sort({ updatedAt: -1 })
      .limit(6)
      .lean();

    res.json({
      success: true,
      data: {
        ...stats,
        period: {
          startDate,
          endDate
        },
        presets,
        recentTransactions,
        todayAttendance
      }
    });
  } catch (error) {
    next(error);
  }
};
