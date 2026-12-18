import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import ActivityLog from '../models/ActivityLog.js';

const daysFromNow = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

const seedDatabase = async () => {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    ActivityLog.deleteMany({}),
  ]);

  const users = await User.create([
    {
      name: 'Deep Sanghvi',
      email: 'admin@prazeon.test',
      password: 'Admin@123',
      role: 'admin',
      department: 'Management',
      designation: 'Engineering Manager',
      phone: '+91 98765 00001',
      isActive: true,
    },
    {
      name: 'Rahul Sharma',
      email: 'rahul@prazeon.test',
      password: 'Employee@123',
      role: 'employee',
      department: 'Engineering',
      designation: 'Backend Developer',
      phone: '+91 98765 11101',
      isActive: true,
    },
    {
      name: 'Priya Patel',
      email: 'priya@prazeon.test',
      password: 'Employee@123',
      role: 'employee',
      department: 'Engineering',
      designation: 'Frontend Developer',
      phone: '+91 98765 11102',
      isActive: true,
    },
    {
      name: 'Ananya Verma',
      email: 'ananya@prazeon.test',
      password: 'Employee@123',
      role: 'employee',
      department: 'Design',
      designation: 'UI/UX Designer',
      phone: '+91 98765 11103',
      isActive: true,
    },
    {
      name: 'Vikram Nair',
      email: 'vikram@prazeon.test',
      password: 'Employee@123',
      role: 'employee',
      department: 'QA',
      designation: 'QA Engineer',
      phone: '+91 98765 11104',
      isActive: true,
    },
    {
      name: 'Karan Mehta',
      email: 'karan@prazeon.test',
      password: 'Employee@123',
      role: 'employee',
      department: 'Marketing',
      designation: 'Growth Specialist',
      phone: '+91 98765 11105',
      isActive: false,
    },
  ]);

  const [admin, rahul, priya, ananya, vikram] = users;

  const projects = await Project.create([
    {
      name: 'Customer Portal Redesign',
      description: 'Revamp customer self-service portal with modern UI, SSO, and analytics.',
      deadline: daysFromNow(18),
      priority: 'High',
      status: 'Active',
      members: [rahul._id, priya._id, ananya._id, vikram._id],
      createdBy: admin._id,
    },
    {
      name: 'Internal HR & Payroll API',
      description: 'RESTful microservice for attendance sync, leave approvals, and payslips.',
      deadline: daysFromNow(10),
      priority: 'High',
      status: 'Active',
      members: [rahul._id, vikram._id],
      createdBy: admin._id,
    },
    {
      name: 'Mobile Design System',
      description: 'Unified Figma tokens, accessible components, and dark mode guidelines.',
      deadline: daysFromNow(30),
      priority: 'Medium',
      status: 'On Hold',
      members: [priya._id, ananya._id],
      createdBy: admin._id,
    },
    {
      name: 'Q4 Security & Compliance Audit',
      description: 'Penetration test fixes, dependency patching, and OWASP verification.',
      deadline: daysFromNow(-2),
      priority: 'Low',
      status: 'Completed',
      members: [rahul._id, priya._id, vikram._id],
      createdBy: admin._id,
    },
  ]);

  const [portal, hrApi, designSys, securityAudit] = projects;

  const tasks = await Task.create([
    // Customer Portal Redesign (6 tasks)
    {
      title: 'Design portal dashboard wireframes',
      description: 'Create responsive wireframes for desktop and mobile views.',
      project: portal._id,
      assignedTo: ananya._id,
      deadline: daysFromNow(-3),
      priority: 'High',
      status: 'Completed',
      remarks: 'Approved by product stakeholders in Figma review.',
      completedAt: daysFromNow(-4),
      createdBy: admin._id,
    },
    {
      title: 'Build JWT authentication flow',
      description: 'Implement login, token refresh, and role-based route guards.',
      project: portal._id,
      assignedTo: rahul._id,
      deadline: daysFromNow(2),
      priority: 'High',
      status: 'Completed',
      remarks: 'Integrated bcrypt hashing and JWT middleware with unit tests.',
      completedAt: daysFromNow(-1),
      createdBy: admin._id,
    },
    {
      title: 'Implement responsive sidebar & navigation',
      description: 'Create collapsible Tailwind sidebar and mobile drawer.',
      project: portal._id,
      assignedTo: priya._id,
      deadline: daysFromNow(4),
      priority: 'Medium',
      status: 'In Progress',
      createdBy: admin._id,
    },
    {
      title: 'Integrate billing summary API',
      description: 'Connect invoice table with backend pagination endpoints.',
      project: portal._id,
      assignedTo: priya._id,
      deadline: daysFromNow(-1), // Overdue
      priority: 'High',
      status: 'Pending',
      createdBy: admin._id,
    },
    {
      title: 'Write end-to-end checkout test suite',
      description: 'Cover happy path and payment validation failures.',
      project: portal._id,
      assignedTo: vikram._id,
      deadline: daysFromNow(8),
      priority: 'Medium',
      status: 'Pending',
      createdBy: admin._id,
    },
    {
      title: 'Audit WCAG AA color contrast',
      description: 'Verify badge and button contrast across all portal screens.',
      project: portal._id,
      assignedTo: ananya._id,
      deadline: daysFromNow(12),
      priority: 'Low',
      status: 'In Progress',
      createdBy: admin._id,
    },

    // Internal HR & Payroll API (6 tasks)
    {
      title: 'Design attendance MongoDB schema',
      description: 'Add compound indexes for employeeId and attendanceDate.',
      project: hrApi._id,
      assignedTo: rahul._id,
      deadline: daysFromNow(-5),
      priority: 'High',
      status: 'Completed',
      remarks: 'Schema and indexes deployed to staging cluster.',
      completedAt: daysFromNow(-5),
      createdBy: admin._id,
    },
    {
      title: 'Build leave approval workflow endpoints',
      description: 'Create submit, approve, and reject endpoints with manager validation.',
      project: hrApi._id,
      assignedTo: rahul._id,
      deadline: daysFromNow(3),
      priority: 'High',
      status: 'In Progress',
      createdBy: admin._id,
    },
    {
      title: 'Implement payslip PDF export service',
      description: 'Generate downloadable monthly payslips per employee.',
      project: hrApi._id,
      assignedTo: rahul._id,
      deadline: daysFromNow(-2), // Overdue
      priority: 'Medium',
      status: 'Pending',
      createdBy: admin._id,
    },
    {
      title: 'Create Postman regression collection',
      description: 'Add assertions for 401, 403, and 400 error responses.',
      project: hrApi._id,
      assignedTo: vikram._id,
      deadline: daysFromNow(5),
      priority: 'Medium',
      status: 'In Progress',
      createdBy: admin._id,
    },
    {
      title: 'Load test payroll batch endpoint',
      description: 'Benchmark 500 concurrent requests with k6.',
      project: hrApi._id,
      assignedTo: vikram._id,
      deadline: daysFromNow(9),
      priority: 'Low',
      status: 'Pending',
      createdBy: admin._id,
    },
    {
      title: 'Configure rate limiting on auth routes',
      description: 'Prevent credential stuffing on HR portal login.',
      project: hrApi._id,
      assignedTo: rahul._id,
      deadline: daysFromNow(-1),
      priority: 'High',
      status: 'Completed',
      remarks: 'Configured express-rate-limit with 15-minute sliding window.',
      completedAt: daysFromNow(-2),
      createdBy: admin._id,
    },

    // Mobile Design System (4 tasks)
    {
      title: 'Define typography & spacing tokens',
      description: 'Standardize font scale and 4px spacing grid.',
      project: designSys._id,
      assignedTo: ananya._id,
      deadline: daysFromNow(14),
      priority: 'Medium',
      status: 'Completed',
      remarks: 'Published token JSON and Figma variable library.',
      completedAt: daysFromNow(-3),
      createdBy: admin._id,
    },
    {
      title: 'Build accessible modal & drawer primitives',
      description: 'Support keyboard Escape close and focus trapping.',
      project: designSys._id,
      assignedTo: priya._id,
      deadline: daysFromNow(16),
      priority: 'Medium',
      status: 'In Progress',
      createdBy: admin._id,
    },
    {
      title: 'Document button & badge variants',
      description: 'Create usage guidelines for semantic status colors.',
      project: designSys._id,
      assignedTo: ananya._id,
      deadline: daysFromNow(20),
      priority: 'Low',
      status: 'Pending',
      createdBy: admin._id,
    },
    {
      title: 'Set up Storybook visual snapshots',
      description: 'Automate component visual regression checks.',
      project: designSys._id,
      assignedTo: priya._id,
      deadline: daysFromNow(25),
      priority: 'Low',
      status: 'Pending',
      createdBy: admin._id,
    },

    // Q4 Security & Compliance Audit (4 tasks - all completed)
    {
      title: 'Enable Helmet HTTP security headers',
      description: 'Configure CSP and HSTS headers across Express services.',
      project: securityAudit._id,
      assignedTo: rahul._id,
      deadline: daysFromNow(-6),
      priority: 'High',
      status: 'Completed',
      remarks: 'Verified headers via securityheaders.com scan.',
      completedAt: daysFromNow(-6),
      createdBy: admin._id,
    },
    {
      title: 'Sanitize Mongoose query inputs',
      description: 'Ensure strict express-validator rules on all write endpoints.',
      project: securityAudit._id,
      assignedTo: priya._id,
      deadline: daysFromNow(-4),
      priority: 'High',
      status: 'Completed',
      remarks: 'Added validation middleware across auth, users, projects, and tasks.',
      completedAt: daysFromNow(-4),
      createdBy: admin._id,
    },
    {
      title: 'Verify RBAC negative test cases',
      description: 'Confirm employees receive 403 on all admin-only routes.',
      project: securityAudit._id,
      assignedTo: vikram._id,
      deadline: daysFromNow(-3),
      priority: 'Medium',
      status: 'Completed',
      remarks: 'All 14 negative RBAC test cases passed.',
      completedAt: daysFromNow(-3),
      createdBy: admin._id,
    },
    {
      title: 'Rotate staging environment secrets',
      description: 'Update JWT signing key and restrict CORS origins.',
      project: securityAudit._id,
      assignedTo: rahul._id,
      deadline: daysFromNow(-2),
      priority: 'Low',
      status: 'Completed',
      remarks: 'Rotated keys and verified .env.example parity.',
      completedAt: daysFromNow(-2),
      createdBy: admin._id,
    },
  ]);

  await ActivityLog.create([
    {
      user: admin._id,
      action: 'CREATE',
      entityType: 'Project',
      entityId: portal._id,
      message: `${admin.name} created project "${portal.name}"`,
    },
    {
      user: ananya._id,
      action: 'STATUS_CHANGE',
      entityType: 'Task',
      entityId: tasks[0]._id,
      message: `${ananya.name} marked task "${tasks[0].title}" as Completed`,
    },
    {
      user: rahul._id,
      action: 'STATUS_CHANGE',
      entityType: 'Task',
      entityId: tasks[1]._id,
      message: `${rahul.name} marked task "${tasks[1].title}" as Completed`,
    },
    {
      user: priya._id,
      action: 'STATUS_CHANGE',
      entityType: 'Task',
      entityId: tasks[2]._id,
      message: `${priya.name} marked task "${tasks[2].title}" as In Progress`,
    },
  ]);

  console.log(
    `Seeded ${users.length} users, ${projects.length} projects, ${tasks.length} tasks, and 4 activity logs.`
  );
  await mongoose.connection.close();
};

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
