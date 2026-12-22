import express from 'express';
import {
  login,
  getMe,
  logout,
  getAuthStatus,
  setupInitialManager
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { loginValidator, setupManagerValidator } from '../validators/authValidators.js';

const router = express.Router();

router.get('/status', getAuthStatus);
router.post('/setup-initial', setupManagerValidator, validate, setupInitialManager);
router.post('/login', loginValidator, validate, login);
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);

export default router;
