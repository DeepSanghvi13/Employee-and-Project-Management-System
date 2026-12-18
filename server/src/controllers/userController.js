import mongoose from 'mongoose';
import ExcelJS from 'exceljs';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import logActivity from '../utils/logActivity.js';

/**
 * GET /api/users (Admin only)
 * List users with search, department, isActive, and pagination support.
 */
export const getUsers = async (req, res, next) => {
  try {
    const { search = '', department = '', isActive = '', role = '' } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

    const filter = {};
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { designation: regex }];
    }
    if (department.trim()) {
      filter.department = department.trim();
    }
    if (isActive === 'true' || isActive === 'false') {
      filter.isActive = isActive === 'true';
    }
    if (role === 'admin' || role === 'employee') {
      filter.role = role;
    }

    const [users, total, departments] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
      User.distinct('department', { department: { $ne: '' } }),
    ]);

    res.status(200).json({
      users,
      departments: departments.sort(),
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

/**
 * POST /api/users (Admin only)
 * Create a new employee or admin account.
 */
export const createUser = async (req, res, next) => {
  try {
    const { name, email, password, department, designation, phone, role } = req.body;

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'A user with this email already exists.' });
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      role: role || 'employee',
      department: department || '',
      designation: designation || '',
      phone: phone || '',
    });

    await logActivity({
      user: req.user._id,
      action: 'CREATE',
      entityType: 'User',
      entityId: user._id,
      message: `${req.user.name} created ${user.role} account for ${user.name}`,
    });

    res.status(201).json({ user: user.toJSON() });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/users/:id
 * Accessible to admins or the user viewing their own profile.
 */
export const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isSelf = req.user._id.toString() === id;

    if (req.user.role !== 'admin' && !isSelf) {
      return res.status(403).json({ message: 'Access denied. You can only view your own profile.' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const [projects, tasks] = await Promise.all([
      Project.find({ members: id }).select('name status priority deadline').sort({ deadline: 1 }),
      Task.find({ assignedTo: id })
        .populate('project', 'name')
        .sort({ createdAt: -1 }),
    ]);

    res.status(200).json({ user, projects, tasks });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/users/:id
 * Admin can edit full user details; employee can only edit their own name and phone.
 */
export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isSelf = req.user._id.toString() === id;
    const isAdmin = req.user.role === 'admin';

    if (!isAdmin && !isSelf) {
      return res.status(403).json({ message: 'Access denied. You can only update your own profile.' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (!isAdmin) {
      // Employees cannot change restricted fields (role, email, isActive, department, designation)
      const restrictedFields = ['role', 'email', 'isActive'];
      const attemptedRestricted = restrictedFields.some((field) => req.body[field] !== undefined);
      if (attemptedRestricted) {
        return res.status(403).json({
          message: 'Employees cannot modify role, email, or account status.',
        });
      }

      if (req.body.name !== undefined) user.name = req.body.name;
      if (req.body.phone !== undefined) user.phone = req.body.phone;
    } else {
      const { name, email, role, department, designation, phone, isActive } = req.body;

      if (isSelf && isActive === false) {
        return res.status(400).json({ message: 'You cannot deactivate your own account.' });
      }

      if (email !== undefined) {
        const normalizedEmail = email.toLowerCase().trim();
        const duplicate = await User.findOne({ email: normalizedEmail, _id: { $ne: id } });
        if (duplicate) {
          return res.status(409).json({ message: 'Another user already uses this email.' });
        }
        user.email = normalizedEmail;
      }

      if (name !== undefined) user.name = name;
      if (role !== undefined) user.role = role;
      if (department !== undefined) user.department = department;
      if (designation !== undefined) user.designation = designation;
      if (phone !== undefined) user.phone = phone;
      if (isActive !== undefined) user.isActive = isActive;
    }

    await user.save();

    await logActivity({
      user: req.user._id,
      action: 'UPDATE',
      entityType: 'User',
      entityId: user._id,
      message: `${req.user.name} updated profile for ${user.name}`,
    });

    res.status(200).json({ user: user.toJSON() });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/users/:id/status (Admin only)
 * Activate or deactivate a user account (self-deactivation is blocked).
 */
export const toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user._id.toString() === id) {
      return res.status(400).json({ message: 'You cannot deactivate your own account.' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (typeof req.body?.isActive === 'boolean') {
      user.isActive = req.body.isActive;
    } else {
      user.isActive = !user.isActive;
    }

    await user.save();

    await logActivity({
      user: req.user._id,
      action: 'STATUS_CHANGE',
      entityType: 'User',
      entityId: user._id,
      message: `${req.user.name} ${user.isActive ? 'activated' : 'deactivated'} ${user.name}`,
    });

    res.status(200).json({
      user: user.toJSON(),
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/users/:id (Admin only)
 * Blocked for own account or if the employee has non-completed tasks.
 */
export const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user._id.toString() === id) {
      return res.status(400).json({ message: 'You cannot delete your own account.' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Block deletion if employee has pending or in-progress tasks
    const TaskModel = mongoose.models.Task;
    if (TaskModel) {
      const openTasksCount = await TaskModel.countDocuments({
        assignedTo: id,
        status: { $ne: 'Completed' },
      });
      if (openTasksCount > 0) {
        return res.status(400).json({
          message: `Cannot delete employee with ${openTasksCount} non-completed task(s). Please deactivate the account instead.`,
        });
      }
    }

    // Remove deleted user from project membership lists if Project model is registered
    const ProjectModel = mongoose.models.Project;
    if (ProjectModel) {
      await ProjectModel.updateMany({ members: id }, { $pull: { members: id } });
    }

    await user.deleteOne();

    await logActivity({
      user: req.user._id,
      action: 'DELETE',
      entityType: 'User',
      entityId: user._id,
      message: `${req.user.name} deleted user ${user.name}`,
    });

    res.status(200).json({ message: 'User deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/users/export (Admin only)
 * Generate and stream an Excel (.xlsx) report of employees and their task metrics.
 */
export const exportEmployeesExcel = async (_req, res, next) => {
  try {
    const [employees, taskStats] = await Promise.all([
      User.find({ role: 'employee' }).sort({ name: 1 }),
      Task.aggregate([
        {
          $group: {
            _id: '$assignedTo',
            totalTasks: { $sum: 1 },
            completedTasks: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
            inProgressTasks: {
              $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
            },
            pendingTasks: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const statsMap = new Map(taskStats.map((s) => [s._id?.toString(), s]));

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Prazeon EPMS';
    const sheet = workbook.addWorksheet('Employee Report');

    sheet.columns = [
      { header: 'Name', key: 'name', width: 22 },
      { header: 'Email', key: 'email', width: 26 },
      { header: 'Department', key: 'department', width: 16 },
      { header: 'Designation', key: 'designation', width: 22 },
      { header: 'Phone', key: 'phone', width: 18 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Total Tasks', key: 'totalTasks', width: 13 },
      { header: 'Completed', key: 'completedTasks', width: 13 },
      { header: 'In Progress', key: 'inProgressTasks', width: 13 },
      { header: 'Pending', key: 'pendingTasks', width: 12 },
    ];

    sheet.getRow(1).font = { bold: true };

    for (const emp of employees) {
      const stats = statsMap.get(emp._id.toString()) || {
        totalTasks: 0,
        completedTasks: 0,
        inProgressTasks: 0,
        pendingTasks: 0,
      };
      sheet.addRow({
        name: emp.name,
        email: emp.email,
        department: emp.department || '-',
        designation: emp.designation || '-',
        phone: emp.phone || '-',
        status: emp.isActive ? 'Active' : 'Inactive',
        totalTasks: stats.totalTasks,
        completedTasks: stats.completedTasks,
        inProgressTasks: stats.inProgressTasks,
        pendingTasks: stats.pendingTasks,
      });
    }

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="employee-report.xlsx"');

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    next(error);
  }
};
