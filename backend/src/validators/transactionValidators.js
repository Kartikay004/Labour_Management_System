import { body, param, query } from 'express-validator';
import { isValidDateString } from '../utils/dateUtils.js';

export const createTransactionValidator = [
  body('labourerId')
    .notEmpty()
    .withMessage('Labourer ID is required')
    .isMongoId()
    .withMessage('Invalid Labourer ID format'),
  body('transactionDate')
    .notEmpty()
    .withMessage('Transaction date is required')
    .custom((val) => {
      if (!isValidDateString(val)) {
        throw new Error('Transaction date must be in YYYY-MM-DD format');
      }
      return true;
    }),
  body('type')
    .notEmpty()
    .withMessage('Transaction type is required')
    .isIn(['Advance', 'Wage Payment', 'Refund/Credit'])
    .withMessage('Type must be Advance, Wage Payment, or Refund/Credit'),
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be greater than zero'),
  body('paymentMethod')
    .optional()
    .isIn(['Cash', 'Bank Transfer', 'UPI', 'Other'])
    .withMessage('Invalid payment method'),
  body('referenceNumber')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 }),
  body('remarks')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 300 })
];

export const updateTransactionValidator = [
  param('id').isMongoId().withMessage('Invalid Transaction ID format'),
  body('transactionDate')
    .optional()
    .custom((val) => {
      if (!isValidDateString(val)) {
        throw new Error('Transaction date must be in YYYY-MM-DD format');
      }
      return true;
    }),
  body('type')
    .optional()
    .isIn(['Advance', 'Wage Payment', 'Refund/Credit']),
  body('amount')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be greater than zero'),
  body('paymentMethod')
    .optional()
    .isIn(['Cash', 'Bank Transfer', 'UPI', 'Other']),
  body('referenceNumber')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 }),
  body('remarks')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 300 })
];
