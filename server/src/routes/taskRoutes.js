import express from 'express';
import { body } from 'express-validator';
import {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
} from '../controllers/taskController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.use(protect);

router.get('/', getTasks);

router.post(
  '/',
  authorize('admin'),
  [
    body('title').trim().notEmpty().withMessage('Task title is required.'),
    body('project').isMongoId().withMessage('Valid project ID is required.'),
    body('assignedTo').isMongoId().withMessage('Valid assigned employee ID is required.'),
    body('description').optional().isString().trim(),
    body('deadline').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid deadline date.'),
    body('priority')
      .optional()
      .isIn(['Low', 'Medium', 'High'])
      .withMessage('Priority must be Low, Medium, or High.'),
    body('status')
      .optional()
      .isIn(['Pending', 'In Progress', 'Completed'])
      .withMessage('Invalid task status.'),
    body('remarks').optional().isString().trim(),
  ],
  validate,
  createTask
);

router.get('/:id', getTaskById);

router.put(
  '/:id',
  authorize('admin'),
  [
    body('title').optional().trim().notEmpty().withMessage('Task title cannot be empty.'),
    body('project').optional().isMongoId().withMessage('Valid project ID is required.'),
    body('assignedTo').optional().isMongoId().withMessage('Valid assigned employee ID is required.'),
    body('description').optional().isString().trim(),
    body('deadline').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid deadline date.'),
    body('priority')
      .optional()
      .isIn(['Low', 'Medium', 'High'])
      .withMessage('Priority must be Low, Medium, or High.'),
    body('status')
      .optional()
      .isIn(['Pending', 'In Progress', 'Completed'])
      .withMessage('Invalid task status.'),
    body('remarks').optional().isString().trim(),
  ],
  validate,
  updateTask
);

router.patch(
  '/:id/status',
  [
    body('status')
      .isIn(['Pending', 'In Progress', 'Completed'])
      .withMessage('Status must be Pending, In Progress, or Completed.'),
    body('remarks').optional().isString().trim(),
  ],
  validate,
  updateTaskStatus
);

router.delete('/:id', authorize('admin'), deleteTask);

export default router;
