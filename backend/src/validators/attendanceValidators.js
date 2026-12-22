import { body, param, query } from 'express-validator';
import { isValidDateString } from '../utils/dateUtils.js';

export const bulkAttendanceValidator = [
  body('attendanceDate')
    .notEmpty()
    .withMessage('Attendance date is required')
    .custom((val) => {
      if (!isValidDateString(val)) {
        throw new Error('Attendance date must be in YYYY-MM-DD format');
      }
      return true;
    }),
  body('records')
    .isArray({ min: 1 })
    .withMessage('Records must be a non-empty array of attendance entries'),
  body('records.*.labourerId')
    .isMongoId()
    .withMessage('Each record must contain a valid labourerId'),
  body('records.*.status')
    .isIn(['Present', 'Absent', 'Half Day'])
    .withMessage('Status must be Present, Absent, or Half Day'),
  body('records.*.wageSnapshot')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Wage snapshot must be a non-negative number'),
  body('records.*.remarks')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Remarks cannot exceed 300 characters')
];

export const updateAttendanceValidator = [
  param('id').isMongoId().withMessage('Invalid attendance record ID'),
  body('status')
    .optional()
    .isIn(['Present', 'Absent', 'Half Day'])
    .withMessage('Status must be Present, Absent, or Half Day'),
  body('wageSnapshot')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Wage snapshot must be a non-negative number'),
  body('remarks')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 300 })
];
