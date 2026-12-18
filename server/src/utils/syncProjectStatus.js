import mongoose from 'mongoose';
import Project from '../models/Project.js';
import Task from '../models/Task.js';

const STALE_DAYS = 7;
const STALE_MS = STALE_DAYS * 24 * 60 * 60 * 1000;

/**
 * Compute and persist accurate project status from its tasks and activity age:
 * - All tasks completed -> "Completed"
 * - Any task In Progress (or recently worked with remaining tasks) -> "Active"
 * - No active work for > 7 days on an incomplete project (or explicitly On Hold without In Progress) -> "On Hold"
 * - No tasks started yet -> "Not Started"
 */
export const syncProjectStatuses = async (projectIds) => {
  if (!projectIds || !projectIds.length) return;

  const objectIds = projectIds.map((id) => new mongoose.Types.ObjectId(id));

  const [projects, taskAgg] = await Promise.all([
    Project.find({ _id: { $in: objectIds } }),
    Task.aggregate([
      { $match: { project: { $in: objectIds } } },
      {
        $group: {
          _id: '$project',
          totalTasks: { $sum: 1 },
          completedTasks: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
          inProgressTasks: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
          lastTaskActivity: { $max: '$updatedAt' },
        },
      },
    ]),
  ]);

  const statsMap = new Map(taskAgg.map((row) => [row._id.toString(), row]));
  const now = Date.now();
  const updates = [];

  for (const project of projects) {
    const stats = statsMap.get(project._id.toString());
    const totalTasks = stats?.totalTasks || 0;
    const completedTasks = stats?.completedTasks || 0;
    const inProgressTasks = stats?.inProgressTasks || 0;

    const lastActivityTime = Math.max(
      project.updatedAt ? new Date(project.updatedAt).getTime() : 0,
      stats?.lastTaskActivity ? new Date(stats.lastTaskActivity).getTime() : 0
    );
    const isStale = lastActivityTime > 0 && now - lastActivityTime > STALE_MS;

    let nextStatus = project.status;

    if (totalTasks > 0 && completedTasks === totalTasks) {
      nextStatus = 'Completed';
    } else if (inProgressTasks > 0) {
      nextStatus = 'Active';
    } else if (totalTasks > 0 && completedTasks > 0) {
      if (isStale) {
        nextStatus = 'On Hold';
      } else if (project.status !== 'On Hold') {
        nextStatus = 'Active';
      }
    } else if (totalTasks > 0) {
      // All tasks are Pending
      if (isStale) {
        nextStatus = 'On Hold';
      } else if (project.status === 'Completed') {
        nextStatus = 'Not Started';
      }
    } else if (project.status === 'Completed') {
      nextStatus = 'Not Started';
    }

    if (nextStatus !== project.status) {
      updates.push(
        Project.updateOne({ _id: project._id }, { $set: { status: nextStatus } })
      );
    }
  }

  if (updates.length > 0) {
    await Promise.all(updates);
  }
};

/**
 * Called right after a task is created/updated/status-changed so active work
 * immediately transitions a project from Not Started / On Hold -> Active or Completed.
 */
export const syncProjectStatusOnTaskChange = async (projectId) => {
  if (!projectId) return;
  const project = await Project.findById(projectId);
  if (!project) return;

  const tasks = await Task.find({ project: project._id }).select('status');
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'In Progress').length;

  let nextStatus = project.status;
  if (totalTasks > 0 && completedTasks === totalTasks) {
    nextStatus = 'Completed';
  } else if (inProgressTasks > 0 || (completedTasks > 0 && completedTasks < totalTasks)) {
    nextStatus = 'Active';
  } else if (totalTasks === 0 || (completedTasks === 0 && inProgressTasks === 0)) {
    if (project.status === 'Completed') {
      nextStatus = 'Not Started';
    }
  }

  if (nextStatus !== project.status) {
    project.status = nextStatus;
    await project.save();
  }
};
