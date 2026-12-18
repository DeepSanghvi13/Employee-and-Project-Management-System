import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';

/**
 * POST /api/auth/login
 * Authenticate user by email & password and return JWT token + sanitized user profile.
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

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

    const token = generateToken(user);
    // Remove password before sending response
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
 * POST /api/auth/logout
 * Stateless JWT logout confirmation (client discards stored token).
 */
export const logout = (_req, res) => {
  res.status(200).json({ message: 'Logged out successfully.' });
};
