import express from 'express';
import {
  createTransaction,
  getTransactions,
  getTransactionById,
  updateTransaction,
  deleteTransaction
} from '../controllers/transactionController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  createTransactionValidator,
  updateTransactionValidator
} from '../validators/transactionValidators.js';

const router = express.Router();

router.use(protect);

router.post('/', createTransactionValidator, validate, createTransaction);
router.get('/', getTransactions);
router.get('/:id', getTransactionById);
router.put('/:id', updateTransactionValidator, validate, updateTransaction);
router.delete('/:id', deleteTransaction);

export default router;
