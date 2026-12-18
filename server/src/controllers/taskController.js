import Task from '../models/Task.js';
import Project from '../models/Project.js';
import User from '../models/User.js';
import logActivity from '../utils/logActivity.js';
import { syncProjectStatusOnTaskChange } from '../utils/syncProjectStatus.js';

/**
 * Ensure the assignee exists and is automatically added to project.members if missing.
 */
const ensureAssigneeInProject = async (projectId, userId) => {
  const [project, assignee] = await Promise.all([
    Project.findById(projectId),
    User.findById(userId),
  ]);

  if (!project) {
    const err = new Error('Project not found.');
    err.statusCode = 404;
    throw err;
  }
  if (!assignee) {
    const err = new Error('Assigned employee not found.');
    err.statusCode = 404;
    throw err;
  }

  // Automatically add task assignee to project members if not already a member
  await Project.updateOne({ _id: project._id }, { $addToSet: { members: assignee._id } });

  return { project, assignee };
};

/**
 * GET /api/tasks
 * Admin gets all tasks (filterable); employees get only tasks assigned to them.
 */
export const getTasks = async (req, res, next) => {
  try {
    const { status = '', priority = '', project = '', assignedTo = '', search = '' } = req.query;
    const filter = {};

    if (req.user.role !== 'admin') {
      filter.assignedTo = req.user._id;
    } else if (assignedTo.trim()) {
      filter.assignedTo = assignedTo.trim();
    }

    if (status.trim()) filter.status = status.trim();
    if (priority.trim()) filter.priority = priority.trim();
    if (project.trim()) filter.project = project.trim();

    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const tasks = await Task.find(filter)
      .populate('project', 'name deadline status priority')
      .populate('assignedTo', 'name email department designation')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ tasks });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/tasks (Admin only)
 */
export const createTask = async (req, res, next) => {
  try {
    const { title, description, project, assignedTo, deadline, priority, status, remarks } =
      req.body;

    await ensureAssigneeInProject(project, assignedTo);

    const nextStatus = status || 'Pending';
    let completedAt = null;
    const trimmedRemarks = (remarks || '').trim();

    if (nextStatus === 'Completed') {
      if (!trimmedRemarks) {
        return res.status(400).json({
          message: 'Completion remarks are required when creating a task as Completed.',
        });
      }
      completedAt = new Date();
    }

    const task = await Task.create({
      title,
      description: description || '',
      project,
      assignedTo,
      deadline: deadline || undefined,
      priority: priority || 'Medium',
      status: nextStatus,
      remarks: trimmedRemarks,
      completedAt,
      createdBy: req.user._id,
    });

    await task.populate('project', 'name deadline status priority');
    await task.populate('assignedTo', 'name email department designation');
    await task.populate('createdBy', 'name email');

    await syncProjectStatusOnTaskChange(project);

    await logActivity({
      user: req.user._id,
      action: 'CREATE',
      entityType: 'Task',
      entityId: task._id,
      message: `${req.user.name} assigned task "${task.title}" to ${task.assignedTo.name}`,
    });

    res.status(201).json({ task });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/tasks/:id
 * Admin or the assigned employee.
 */
export const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('project', 'name deadline status priority')
      .populate('assignedTo', 'name email department designation')
      .populate('createdBy', 'name email');

    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    if (
      req.user.role !== 'admin' &&
      task.assignedTo._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: 'Access denied. You can only view tasks assigned to you.',
      });
    }

    res.status(200).json({ task });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/tasks/:id (Admin only)
 */
export const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    const { title, description, project, assignedTo, deadline, priority, status, remarks } =
      req.body;

    const targetProject = project || task.project;
    const targetAssignee = assignedTo || task.assignedTo;
    await ensureAssigneeInProject(targetProject, targetAssignee);

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (project !== undefined) task.project = project;
    if (assignedTo !== undefined) task.assignedTo = assignedTo;
    if (deadline !== undefined) task.deadline = deadline || null;
    if (priority !== undefined) task.priority = priority;
    if (remarks !== undefined) task.remarks = remarks.trim();

    if (status !== undefined) {
      if (status === 'Completed') {
        const finalRemarks = remarks !== undefined ? remarks.trim() : task.remarks;
        if (!finalRemarks) {
          return res.status(400).json({
            message: 'Completion remarks are required when marking a task as Completed.',
          });
        }
        task.completedAt = task.completedAt || new Date();
      } else {
        task.completedAt = null;
      }
      task.status = status;
    }

    await task.save();
    await syncProjectStatusOnTaskChange(task.project);

    await task.populate('project', 'name deadline status priority');
    await task.populate('assignedTo', 'name email department designation');
    await task.populate('createdBy', 'name email');

    await logActivity({
      user: req.user._id,
      action: 'UPDATE',
      entityType: 'Task',
      entityId: task._id,
      message: `${req.user.name} updated task "${task.title}"`,
    });

    res.status(200).json({ task });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/tasks/:id/status
 * Accessible to admin or the assigned employee.
 * Remarks are required when marking a task Completed; moving back clears completedAt.
 */
export const updateTaskStatus = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    if (
      req.user.role !== 'admin' &&
      task.assignedTo.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: 'Access denied. You can only update status on your own tasks.',
      });
    }

    const { status, remarks } = req.body;

    if (status === 'Completed') {
      const trimmedRemarks = (remarks ?? '').trim();
      if (!trimmedRemarks) {
        return res.status(400).json({
          message: 'Completion remarks are required when marking a task as Completed.',
        });
      }
      task.remarks = trimmedRemarks;
      task.completedAt = new Date();
    } else {
      // Moving back from Completed clears completedAt
      task.completedAt = null;
      if (remarks !== undefined) {
        task.remarks = remarks.trim();
      }
    }

    task.status = status;
    await task.save();

    await syncProjectStatusOnTaskChange(task.project);

    await task.populate('project', 'name deadline status priority');
    await task.populate('assignedTo', 'name email department designation');
    await task.populate('createdBy', 'name email');

    await logActivity({
      user: req.user._id,
      action: 'STATUS_CHANGE',
      entityType: 'Task',
      entityId: task._id,
      message: `${req.user.name} marked task "${task.title}" as ${task.status}`,
    });

    res.status(200).json({ task });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/tasks/:id (Admin only)
 */
export const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    const projectId = task.project;
    await task.deleteOne();
    await syncProjectStatusOnTaskChange(projectId);

    await logActivity({
      user: req.user._id,
      action: 'DELETE',
      entityType: 'Task',
      entityId: task._id,
      message: `${req.user.name} deleted task "${task.title}"`,
    });

    res.status(200).json({ message: 'Task deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
