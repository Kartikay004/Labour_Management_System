import express from 'express';
import {
  exportPayrollCSV,
  exportLabourerLedgerCSV,
  exportTransactionsCSV
} from '../controllers/exportController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/payroll', exportPayrollCSV);
router.get('/ledger/:id', exportLabourerLedgerCSV);
router.get('/transactions', exportTransactionsCSV);

export default router;
