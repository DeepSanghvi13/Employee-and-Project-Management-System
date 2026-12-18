import mongoose from 'mongoose';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import User from '../models/User.js';
import logActivity from '../utils/logActivity.js';
import { syncProjectStatuses } from '../utils/syncProjectStatus.js';

/**
 * Aggregate task counts per project ID and return a Map<projectId, stats>.
 */
export const getProjectTaskStatsMap = async (projectIds) => {
  if (!projectIds.length) return new Map();

  const stats = await Task.aggregate([
    { $match: { project: { $in: projectIds.map((id) => new mongoose.Types.ObjectId(id)) } } },
    {
      $group: {
        _id: '$project',
        totalTasks: { $sum: 1 },
        pendingTasks: {
          $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] },
        },
        inProgressTasks: {
          $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
        },
        completedTasks: {
          $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
        },
      },
    },
  ]);

  const map = new Map();
  for (const row of stats) {
    const progress =
      row.totalTasks > 0 ? Math.round((row.completedTasks / row.totalTasks) * 100) : 0;
    map.set(row._id.toString(), {
      totalTasks: row.totalTasks,
      pendingTasks: row.pendingTasks,
      inProgressTasks: row.inProgressTasks,
      completedTasks: row.completedTasks,
      progress,
    });
  }
  return map;
};

const attachStats = (projectDoc, statsMap) => {
  const obj = projectDoc.toJSON();
  const stats = statsMap.get(obj._id.toString()) || {
    totalTasks: 0,
    pendingTasks: 0,
    inProgressTasks: 0,
    completedTasks: 0,
    progress: 0,
  };
  return { ...obj, ...stats };
};

/**
 * GET /api/projects
 * Admin sees all projects; employees see only projects they are members of.
 */
export const getProjects = async (req, res, next) => {
  try {
    const { search = '', status = '', priority = '' } = req.query;
    const filter = {};

    if (req.user.role !== 'admin') {
      filter.members = req.user._id;
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { description: regex }];
    }
    if (status.trim()) {
      filter.status = status.trim();
    }
    if (priority.trim()) {
      filter.priority = priority.trim();
    }

    const projectsToSync = await Project.find(
      req.user.role !== 'admin' ? { members: req.user._id } : {}
    ).select('_id');
    await syncProjectStatuses(projectsToSync.map((p) => p._id));

    const projects = await Project.find(filter)
      .populate('members', 'name email department designation isActive')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    const statsMap = await getProjectTaskStatsMap(projects.map((p) => p._id));
    const enriched = projects.map((p) => attachStats(p, statsMap));

    res.status(200).json({ projects: enriched });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/projects (Admin only)
 */
export const createProject = async (req, res, next) => {
  try {
    const { name, description, deadline, priority, status, members = [] } = req.body;

    const uniqueMembers = [...new Set(members.map((m) => m.toString()))];
    if (uniqueMembers.length > 0) {
      const count = await User.countDocuments({ _id: { $in: uniqueMembers } });
      if (count !== uniqueMembers.length) {
        return res.status(400).json({ message: 'One or more selected members do not exist.' });
      }
    }

    const project = await Project.create({
      name,
      description: description || '',
      deadline,
      priority: priority || 'Medium',
      status: status || 'Not Started',
      members: uniqueMembers,
      createdBy: req.user._id,
    });

    await project.populate('members', 'name email department designation isActive');
    await project.populate('createdBy', 'name email');

    await logActivity({
      user: req.user._id,
      action: 'CREATE',
      entityType: 'Project',
      entityId: project._id,
      message: `${req.user.name} created project "${project.name}"`,
    });

    const statsMap = new Map();
    res.status(201).json({ project: attachStats(project, statsMap) });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/projects/:id
 * Admin sees any project; employee can view only if they are a member.
 */
export const getProjectById = async (req, res, next) => {
  try {
    await syncProjectStatuses([req.params.id]);

    const project = await Project.findById(req.params.id)
      .populate('members', 'name email department designation isActive')
      .populate('createdBy', 'name email');

    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    if (req.user.role !== 'admin') {
      const isMember = project.members.some(
        (m) => m._id.toString() === req.user._id.toString()
      );
      if (!isMember) {
        return res.status(403).json({
          message: 'Access denied. You are not assigned to this project.',
        });
      }
    }

    const [statsMap, tasks] = await Promise.all([
      getProjectTaskStatsMap([project._id]),
      Task.find({ project: project._id })
        .populate('assignedTo', 'name email department designation')
        .sort({ createdAt: -1 }),
    ]);

    res.status(200).json({
      project: attachStats(project, statsMap),
      tasks,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/projects/:id (Admin only)
 */
export const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const { name, description, deadline, priority, status, members } = req.body;

    if (members !== undefined) {
      const uniqueMembers = [...new Set(members.map((m) => m.toString()))];
      if (uniqueMembers.length > 0) {
        const count = await User.countDocuments({ _id: { $in: uniqueMembers } });
        if (count !== uniqueMembers.length) {
          return res.status(400).json({ message: 'One or more selected members do not exist.' });
        }
      }
      project.members = uniqueMembers;
    }

    if (name !== undefined) project.name = name;
    if (description !== undefined) project.description = description;
    if (deadline !== undefined) project.deadline = deadline;
    if (priority !== undefined) project.priority = priority;
    if (status !== undefined) project.status = status;

    await project.save();
    await project.populate('members', 'name email department designation isActive');
    await project.populate('createdBy', 'name email');

    await logActivity({
      user: req.user._id,
      action: 'UPDATE',
      entityType: 'Project',
      entityId: project._id,
      message: `${req.user.name} updated project "${project.name}"`,
    });

    const statsMap = await getProjectTaskStatsMap([project._id]);
    res.status(200).json({ project: attachStats(project, statsMap) });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/projects/:id (Admin only)
 * Deleting a project also deletes all of its tasks.
 */
export const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const deletedTasks = await Task.deleteMany({ project: project._id });
    await project.deleteOne();

    await logActivity({
      user: req.user._id,
      action: 'DELETE',
      entityType: 'Project',
      entityId: project._id,
      message: `${req.user.name} deleted project "${project.name}" (${deletedTasks.deletedCount} tasks removed)`,
    });

    res.status(200).json({
      message: 'Project and its associated tasks deleted successfully.',
      deletedTasksCount: deletedTasks.deletedCount,
    });
  } catch (error) {
    next(error);
  }
};
