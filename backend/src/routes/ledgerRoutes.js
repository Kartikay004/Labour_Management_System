import express from 'express';
import {
  getLabourerLedgerReport,
  getPayrollSummaryReport,
  settleLabourerBalance
} from '../controllers/ledgerController.js';
import { protect } from '../middleware/authMiddleware.js';
import { labourerIdParamValidator } from '../validators/labourerValidators.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.use(protect);

router.get('/labourer/:id', labourerIdParamValidator, validate, getLabourerLedgerReport);
router.get('/payroll-summary', getPayrollSummaryReport);
router.post('/settle/:id', labourerIdParamValidator, validate, settleLabourerBalance);

export default router;
