import express from 'express';
import { body } from 'express-validator';
import {
  getProjects,
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
} from '../controllers/projectController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.use(protect);

router.get('/', getProjects);

router.post(
  '/',
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Project name is required.'),
    body('deadline').isISO8601().withMessage('Valid project deadline is required.'),
    body('description').optional().isString().trim(),
    body('priority')
      .optional()
      .isIn(['Low', 'Medium', 'High'])
      .withMessage('Priority must be Low, Medium, or High.'),
    body('status')
      .optional()
      .isIn(['Not Started', 'Active', 'On Hold', 'Completed'])
      .withMessage('Invalid project status.'),
    body('members').optional().isArray().withMessage('Members must be an array of user IDs.'),
    body('members.*').optional().isMongoId().withMessage('Each member must be a valid user ID.'),
  ],
  validate,
  createProject
);

router.get('/:id', getProjectById);

router.put(
  '/:id',
  authorize('admin'),
  [
    body('name').optional().trim().notEmpty().withMessage('Project name cannot be empty.'),
    body('deadline').optional().isISO8601().withMessage('Valid project deadline is required.'),
    body('description').optional().isString().trim(),
    body('priority')
      .optional()
      .isIn(['Low', 'Medium', 'High'])
      .withMessage('Priority must be Low, Medium, or High.'),
    body('status')
      .optional()
      .isIn(['Not Started', 'Active', 'On Hold', 'Completed'])
      .withMessage('Invalid project status.'),
    body('members').optional().isArray().withMessage('Members must be an array of user IDs.'),
    body('members.*').optional().isMongoId().withMessage('Each member must be a valid user ID.'),
  ],
  validate,
  updateProject
);

router.delete('/:id', authorize('admin'), deleteProject);

export default router;
