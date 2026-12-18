import express from 'express';
import rateLimit from 'express-rate-limit';
import { body } from 'express-validator';
import {
  login,
  getMe,
  changePassword,
  adminForgotPassword,
  logout,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

// Rate-limit login attempts to mitigate brute-force attacks
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 20 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again later.' },
});

router.post(
  '/login',
  loginLimiter,
  [
    body('email').isEmail().withMessage('Please provide a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
    body('role')
      .optional()
      .isIn(['admin', 'employee'])
      .withMessage('Role portal must be admin or employee.'),
  ],
  validate,
  login
);

router.post(
  '/admin-forgot-password',
  loginLimiter,
  [
    body('email').isEmail().withMessage('Please provide a valid administrator email.'),
    body('phone')
      .trim()
      .matches(/^\d{10}$/)
      .withMessage('Registered mobile number must be 10 digits.'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters long.'),
  ],
  validate,
  adminForgotPassword
);

router.get('/me', protect, getMe);

router.put(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters long.'),
  ],
  validate,
  changePassword
);

router.post('/logout', logout);

export default router;
