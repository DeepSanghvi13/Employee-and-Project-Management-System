import express from 'express';
import {
  getAdminDashboard,
  getEmployeeDashboard,
  getActivityLogs,
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';

const router = express.Router();

router.use(protect);

router.get('/admin', authorize('admin'), getAdminDashboard);
router.get('/employee', authorize('employee', 'admin'), getEmployeeDashboard);
router.get('/activity', authorize('admin'), getActivityLogs);

export default router;
