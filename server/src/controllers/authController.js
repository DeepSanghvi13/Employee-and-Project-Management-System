import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import logActivity from '../utils/logActivity.js';

/**
 * POST /api/auth/login
 * Authenticate user by email & password and return JWT token + sanitized user profile.
 * If `role` ('admin' | 'employee') is provided, enforces that the user belongs to that portal.
 */
export const login = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'Your account has been deactivated. Please contact an administrator.',
      });
    }

    if (role === 'employee' && user.role !== 'employee') {
      return res.status(403).json({
        message: 'Administrators cannot log in through the Employee tab. Switch to Administrator.',
      });
    }

    if (role === 'admin' && user.role !== 'admin') {
      return res.status(403).json({
        message: 'Employees cannot log in through the Administrator tab. Switch to Employee.',
      });
    }

    const token = generateToken(user);
    const userObj = user.toJSON();

    res.status(200).json({ token, user: userObj });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 * Return the currently authenticated user's profile.
 */
export const getMe = async (req, res) => {
  res.status(200).json({ user: req.user });
};

/**
 * PUT /api/auth/change-password
 * Allow any authenticated user to update their own password after verifying currentPassword.
 */
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({ message: 'Password updated successfully.' });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/admin-forgot-password
 * Verify an administrator's email + registered 10-digit mobile number and set a new password.
 */
export const adminForgotPassword = async (req, res, next) => {
  try {
    const { email, phone, newPassword } = req.body;

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(404).json({ message: 'No account found with this email address.' });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        message: 'Self-service password reset is only available for administrators.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'This administrator account is deactivated.',
      });
    }

    const storedDigits = (user.phone || '').replace(/\D/g, '').slice(-10);
    const inputDigits = (phone || '').replace(/\D/g, '').slice(-10);

    if (!storedDigits || storedDigits !== inputDigits) {
      return res.status(400).json({
        message: 'Registered mobile number does not match this administrator account.',
      });
    }

    user.password = newPassword;
    await user.save();

    await logActivity({
      user: user._id,
      action: 'UPDATE',
      entityType: 'User',
      entityId: user._id,
      message: `${user.name} reset administrator password`,
    });

    res.status(200).json({
      message: 'Administrator password updated successfully. Please sign in with your new password.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/logout
 * Stateless JWT logout confirmation (client discards stored token).
 */
export const logout = (_req, res) => {
  res.status(200).json({ message: 'Logged out successfully.' });
};
