import express from 'express';
import {
  getLabourers,
  getLabourerById,
  createLabourer,
  updateLabourer,
  archiveLabourer,
  restoreLabourer,
  checkDeletionStatus,
  deleteLabourer
} from '../controllers/labourerController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  createLabourerValidator,
  updateLabourerValidator,
  labourerIdParamValidator
} from '../validators/labourerValidators.js';

const router = express.Router();

router.use(protect);

router.get('/', getLabourers);
router.post('/', createLabourerValidator, validate, createLabourer);
router.get('/:id', labourerIdParamValidator, validate, getLabourerById);
router.put('/:id', updateLabourerValidator, validate, updateLabourer);
router.patch('/:id/archive', labourerIdParamValidator, validate, archiveLabourer);
router.patch('/:id/restore', labourerIdParamValidator, validate, restoreLabourer);
router.get('/:id/deletion-check', labourerIdParamValidator, validate, checkDeletionStatus);
router.delete('/:id', labourerIdParamValidator, validate, deleteLabourer);

export default router;
