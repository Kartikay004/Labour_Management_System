import { body, param, query } from 'express-validator';
import { isValidDateString } from '../utils/dateUtils.js';

export const createLabourerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Labourer full name is required')
    .isLength({ max: 120 })
    .withMessage('Name must not exceed 120 characters'),
  body('joiningDate')
    .trim()
    .notEmpty()
    .withMessage('Joining date is required')
    .custom((val) => {
      if (!isValidDateString(val)) {
        throw new Error('Joining date must be a valid date in YYYY-MM-DD format');
      }
      return true;
    }),
  body('defaultDailyWage')
    .notEmpty()
    .withMessage('Default daily wage is required')
    .isFloat({ min: 0 })
    .withMessage('Daily wage must be a non-negative number in INR'),
  body('address')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Address cannot exceed 300 characters'),
  body('remarks')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Remarks cannot exceed 500 characters')
];

export const updateLabourerValidator = [
  param('id').isMongoId().withMessage('Invalid Labourer ID format'),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Name cannot be empty')
    .isLength({ max: 120 }),
  body('joiningDate')
    .optional()
    .trim()
    .custom((val) => {
      if (!isValidDateString(val)) {
        throw new Error('Joining date must be in YYYY-MM-DD format');
      }
      return true;
    }),
  body('defaultDailyWage')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Daily wage must be a non-negative number in INR'),
  body('address')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 300 }),
  body('remarks')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 })
];

export const labourerIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid Labourer ID format')
];
