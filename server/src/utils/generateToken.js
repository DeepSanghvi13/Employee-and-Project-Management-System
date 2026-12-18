import jwt from 'jsonwebtoken';

/**
 * Generate a signed JWT access token containing user ID and role.
 */
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

export default generateToken;
