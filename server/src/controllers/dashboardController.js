import User from '../models/User.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import ActivityLog from '../models/ActivityLog.js';
import { getProjectTaskStatsMap } from './projectController.js';
import { syncProjectStatuses } from '../utils/syncProjectStatus.js';

/**
 * GET /api/dashboard/admin (Admin only)
 * Aggregated metrics, project progress overview, priority breakdown, and recent activity.
 */
export const getAdminDashboard = async (_req, res, next) => {
  try {
    const now = new Date();
    const allProjectIds = await Project.find().select('_id');
    await syncProjectStatuses(allProjectIds.map((p) => p._id));

    const [
      totalEmployees,
      activeEmployees,
      projects,
      taskStatusAgg,
      overdueTasks,
      recentActivity,
    ] = await Promise.all([
      User.countDocuments({ role: 'employee' }),
      User.countDocuments({ role: 'employee', isActive: true }),
      Project.find().sort({ deadline: 1 }),
      Task.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Task.countDocuments({
        status: { $ne: 'Completed' },
        deadline: { $lt: now },
      }),
      ActivityLog.find()
        .populate('user', 'name email role')
        .sort({ createdAt: -1 })
        .limit(10),
    ]);

    const statusCounts = {
      Pending: 0,
      'In Progress': 0,
      Completed: 0,
    };
    for (const row of taskStatusAgg) {
      if (Object.hasOwn(statusCounts, row._id)) {
        statusCounts[row._id] = row.count;
      }
    }

    const statsMap = await getProjectTaskStatsMap(projects.map((p) => p._id));
    const projectProgress = projects.map((p) => {
      const stats = statsMap.get(p._id.toString()) || {
        totalTasks: 0,
        completedTasks: 0,
        progress: 0,
      };
      return {
        id: p._id,
        name: p.name,
        status: p.status,
        progress: stats.progress,
        totalTasks: stats.totalTasks,
        completedTasks: stats.completedTasks,
        deadline: p.deadline,
        priority: p.priority,
      };
    });

    const projectsByPriority = { Low: 0, Medium: 0, High: 0 };
    for (const p of projects) {
      if (Object.hasOwn(projectsByPriority, p.priority)) {
        projectsByPriority[p.priority] += 1;
      }
    }

    res.status(200).json({
      totalEmployees,
      activeEmployees,
      totalProjects: projects.length,
      pendingTasks: statusCounts.Pending,
      inProgressTasks: statusCounts['In Progress'],
      completedTasks: statusCounts.Completed,
      overdueTasks,
      projectProgress,
      projectsByPriority,
      recentActivity,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/employee
 * Employee summary counts, assigned projects with progress, and upcoming deadlines.
 */
export const getEmployeeDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const memberProjectIds = await Project.find({ members: userId }).select('_id');
    await syncProjectStatuses(memberProjectIds.map((p) => p._id));

    const [projects, taskStatusAgg, upcomingDeadlines] = await Promise.all([
      Project.find({ members: userId })
        .populate('members', 'name email department')
        .sort({ deadline: 1 }),
      Task.aggregate([
        { $match: { assignedTo: userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Task.find({
        assignedTo: userId,
        status: { $ne: 'Completed' },
        deadline: { $ne: null },
      })
        .populate('project', 'name')
        .sort({ deadline: 1 })
        .limit(8),
    ]);

    const counts = { Pending: 0, 'In Progress': 0, Completed: 0 };
    for (const row of taskStatusAgg) {
      if (Object.hasOwn(counts, row._id)) {
        counts[row._id] = row.count;
      }
    }

    const totalTasks = counts.Pending + counts['In Progress'] + counts.Completed;
    const statsMap = await getProjectTaskStatsMap(projects.map((p) => p._id));
    const assignedProjects = projects.map((p) => {
      const stats = statsMap.get(p._id.toString()) || {
        totalTasks: 0,
        pendingTasks: 0,
        inProgressTasks: 0,
        completedTasks: 0,
        progress: 0,
      };
      return { ...p.toJSON(), ...stats };
    });

    res.status(200).json({
      assignedProjects,
      totalTasks,
      pending: counts.Pending,
      inProgress: counts['In Progress'],
      completed: counts.Completed,
      upcomingDeadlines,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/activity (Admin only)
 * Paginated activity log feed for audit monitoring.
 */
export const getActivityLogs = async (req, res, next) => {
  try {
    const { entityType = '', action = '' } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

    const filter = {};
    if (entityType.trim()) filter.entityType = entityType.trim();
    if (action.trim()) filter.action = action.trim();

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .populate('user', 'name email role')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      ActivityLog.countDocuments(filter),
    ]);

    res.status(200).json({
      logs,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};
