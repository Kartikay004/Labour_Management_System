import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { getJwtSecret } from '../utils/jwt.js';

const generateToken = (id) => {
  return jwt.sign({ id }, getJwtSecret(), {
    expiresIn: '7d'
  });
};

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate manager & get JWT token
 * @access  Public
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      message: 'Logged in successfully',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/auth/me
 * @desc    Get current authenticated user profile
 * @access  Private
 */
export const getMe = async (req, res) => {
  res.json({
    success: true,
    data: {
      user: req.user
    }
  });
};

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user (clears client session)
 * @access  Private
 */
export const logout = async (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
};

/**
 * @route   GET /api/auth/status
 * @desc    Check if initial manager exists
 * @access  Public
 */
export const getAuthStatus = async (req, res, next) => {
  try {
    const userCount = await User.countDocuments();
    res.json({
      success: true,
      hasManager: userCount > 0
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/setup-initial
 * @desc    Set up the first manager account safely if no manager exists
 * @access  Public (only when 0 users exist)
 */
export const setupInitialManager = async (req, res, next) => {
  try {
    const existingCount = await User.countDocuments();
    if (existingCount > 0) {
      return res.status(403).json({
        success: false,
        message: 'Initial manager already configured. Public registration is closed.'
      });
    }

    const { name, email, password } = req.body;
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: 'manager'
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Initial manager account created successfully',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    next(error);
  }
};
