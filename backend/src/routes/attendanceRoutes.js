import express from 'express';
import {
  markDailyBulkAttendance,
  getAttendanceByDate,
  getAttendanceHistory,
  updateSingleAttendance,
  deleteAttendance
} from '../controllers/attendanceController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  bulkAttendanceValidator,
  updateAttendanceValidator
} from '../validators/attendanceValidators.js';

const router = express.Router();

router.use(protect);

router.post('/bulk', bulkAttendanceValidator, validate, markDailyBulkAttendance);
router.get('/date/:date?', getAttendanceByDate);
router.get('/history', getAttendanceHistory);
router.put('/:id', updateAttendanceValidator, validate, updateSingleAttendance);
router.delete('/:id', deleteAttendance);

export default router;
