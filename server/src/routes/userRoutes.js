import express from 'express';
import { body } from 'express-validator';
import {
  getUsers,
  createUser,
  getUserById,
  updateUser,
  toggleUserStatus,
  deleteUser,
  exportEmployeesExcel,
} from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

// All user endpoints require authentication
router.use(protect);

router.get('/', authorize('admin'), getUsers);
router.get('/export', authorize('admin'), exportEmployeesExcel);

router.post(
  '/',
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Name is required.'),
    body('email').isEmail().withMessage('Valid email is required.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long.'),
    body('role')
      .optional()
      .isIn(['admin', 'employee'])
      .withMessage('Role must be admin or employee.'),
    body('department').optional().isString().trim(),
    body('designation').optional().isString().trim(),
    body('phone')
      .optional({ values: 'falsy' })
      .trim()
      .matches(/^\d{10}$/)
      .withMessage('Mobile number must be exactly 10 digits.'),
  ],
  validate,
  createUser
);

router.get('/:id', getUserById);

router.put(
  '/:id',
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty.'),
    body('email').optional().isEmail().withMessage('Valid email is required.'),
    body('role')
      .optional()
      .isIn(['admin', 'employee'])
      .withMessage('Role must be admin or employee.'),
    body('isActive').optional().isBoolean().withMessage('isActive must be a boolean.'),
    body('department').optional().isString().trim(),
    body('designation').optional().isString().trim(),
    body('phone')
      .optional({ values: 'falsy' })
      .trim()
      .matches(/^\d{10}$/)
      .withMessage('Mobile number must be exactly 10 digits.'),
  ],
  validate,
  updateUser
);

router.patch(
  '/:id/status',
  authorize('admin'),
  [body('isActive').optional().isBoolean().withMessage('isActive must be a boolean.')],
  validate,
  toggleUserStatus
);

router.delete('/:id', authorize('admin'), deleteUser);

export default router;
