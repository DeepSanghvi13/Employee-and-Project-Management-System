import test from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import app from '../src/app.js';

let server;
let baseUrl;
let adminToken;
let employeeToken;
let employeeId;
let adminId;
let createdUserId;

test.before(async () => {
  await connectDB();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
});

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Phase 2: Admin login succeeds and never returns password', async () => {
  const { status, data } = await api('/auth/login', {
    method: 'POST',
    body: { email: 'admin@prazeon.test', password: 'Admin@123' },
  });
  assert.equal(status, 200);
  assert.ok(data.token);
  assert.equal(data.user.role, 'admin');
  assert.equal(data.user.password, undefined);
  adminToken = data.token;
  adminId = data.user._id;
});

test('Phase 2: Inactive employee cannot log in', async () => {
  const { status, data } = await api('/auth/login', {
    method: 'POST',
    body: { email: 'karan@prazeon.test', password: 'Employee@123' },
  });
  assert.equal(status, 403);
  assert.match(data.message, /deactivated/i);
});

test('Phase 2: Active employee login succeeds and gets 403 on admin routes', async () => {
  const { status, data } = await api('/auth/login', {
    method: 'POST',
    body: { email: 'rahul@prazeon.test', password: 'Employee@123' },
  });
  assert.equal(status, 200);
  assert.equal(data.user.password, undefined);
  employeeToken = data.token;
  employeeId = data.user._id;

  const listRes = await api('/users', { token: employeeToken });
  assert.equal(listRes.status, 403);

  const createRes = await api('/users', {
    method: 'POST',
    token: employeeToken,
    body: { name: 'Hack', email: 'hack@prazeon.test', password: 'Password123' },
  });
  assert.equal(createRes.status, 403);
});

test('Phase 2: Employee can update own name/phone but not role/email/isActive', async () => {
  const forbidden = await api(`/users/${employeeId}`, {
    method: 'PUT',
    token: employeeToken,
    body: { role: 'admin' },
  });
  assert.equal(forbidden.status, 403);

  const allowed = await api(`/users/${employeeId}`, {
    method: 'PUT',
    token: employeeToken,
    body: { name: 'Rahul S.', phone: '9999988888' },
  });
  assert.equal(allowed.status, 200);
  assert.equal(allowed.data.user.name, 'Rahul S.');
  assert.equal(allowed.data.user.password, undefined);
});

test('Phase 2: Admin user CRUD, search/filter/pagination, and self-protection', async () => {
  const list = await api('/users?department=Engineering&isActive=true&page=1&limit=2', {
    token: adminToken,
  });
  assert.equal(list.status, 200);
  assert.equal(list.data.users.length, 2);
  assert.ok(list.data.users.every((u) => u.password === undefined));

  const created = await api('/users', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Temp Employee',
      email: 'temp@prazeon.test',
      password: 'TempPassword123',
      department: 'Engineering',
      designation: 'Intern',
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.user.password, undefined);
  createdUserId = created.data.user._id;

  const selfDeactivate = await api(`/users/${adminId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { isActive: false },
  });
  assert.equal(selfDeactivate.status, 400);

  const selfDelete = await api(`/users/${adminId}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(selfDelete.status, 400);

  const deleted = await api(`/users/${createdUserId}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(deleted.status, 200);
});

test('Phase 3: Projects, auto-membership, task status/remarks, progress computation, and cascade delete', async () => {
  // Get Priya's ID (another employee)
  const usersRes = await api('/users?search=priya@prazeon.test', { token: adminToken });
  const priyaId = usersRes.data.users[0]._id;

  // Create a project with ONLY Rahul as member
  const projRes = await api('/projects', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Phase 3 Test Project',
      description: 'Testing progress and auto-membership',
      deadline: new Date(Date.now() + 7 * 86400000).toISOString(),
      priority: 'High',
      status: 'Active',
      members: [employeeId],
    },
  });
  assert.equal(projRes.status, 201);
  assert.equal(projRes.data.project.progress, 0);
  const projectId = projRes.data.project._id;

  // Employee (Rahul) can see this project, and only member projects
  const empProjects = await api('/projects', { token: employeeToken });
  assert.equal(empProjects.status, 200);
  assert.ok(empProjects.data.projects.some((p) => p._id === projectId));

  // Admin creates task for Priya -> Priya should be auto-added to project.members
  const priyaTaskRes = await api('/tasks', {
    method: 'POST',
    token: adminToken,
    body: {
      title: 'Priya Task',
      project: projectId,
      assignedTo: priyaId,
      priority: 'Medium',
    },
  });
  assert.equal(priyaTaskRes.status, 201);
  const priyaTaskId = priyaTaskRes.data.task._id;

  // Admin creates task for Rahul
  const rahulTaskRes = await api('/tasks', {
    method: 'POST',
    token: adminToken,
    body: {
      title: 'Rahul Task',
      project: projectId,
      assignedTo: employeeId,
      priority: 'High',
    },
  });
  assert.equal(rahulTaskRes.status, 201);
  const rahulTaskId = rahulTaskRes.data.task._id;

  // Verify Priya was auto-added to project members
  const projDetails = await api(`/projects/${projectId}`, { token: adminToken });
  assert.equal(projDetails.status, 200);
  assert.ok(projDetails.data.project.members.some((m) => m._id === priyaId));

  // Rahul cannot view or update Priya's task (403)
  const forbiddenGet = await api(`/tasks/${priyaTaskId}`, { token: employeeToken });
  assert.equal(forbiddenGet.status, 403);
  const forbiddenPatch = await api(`/tasks/${priyaTaskId}/status`, {
    method: 'PATCH',
    token: employeeToken,
    body: { status: 'In Progress' },
  });
  assert.equal(forbiddenPatch.status, 403);

  // Rahul cannot delete employee with non-completed tasks
  const blockedDelete = await api(`/users/${employeeId}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(blockedDelete.status, 400);
  assert.match(blockedDelete.data.message, /deactivate/i);

  // Marking Completed without remarks returns 400
  const missingRemarks = await api(`/tasks/${rahulTaskId}/status`, {
    method: 'PATCH',
    token: employeeToken,
    body: { status: 'Completed', remarks: '   ' },
  });
  assert.equal(missingRemarks.status, 400);

  // Marking Completed WITH remarks sets completedAt and updates project progress to 50%
  const completedRes = await api(`/tasks/${rahulTaskId}/status`, {
    method: 'PATCH',
    token: employeeToken,
    body: { status: 'Completed', remarks: 'Implemented and verified.' },
  });
  assert.equal(completedRes.status, 200);
  assert.ok(completedRes.data.task.completedAt);

  const midProj = await api(`/projects/${projectId}`, { token: adminToken });
  assert.equal(midProj.data.project.progress, 50);

  // Moving back to In Progress clears completedAt and drops progress back to 0%
  const reopenRes = await api(`/tasks/${rahulTaskId}/status`, {
    method: 'PATCH',
    token: employeeToken,
    body: { status: 'In Progress' },
  });
  assert.equal(reopenRes.status, 200);
  assert.equal(reopenRes.data.task.completedAt, null);

  const reopenedProj = await api(`/projects/${projectId}`, { token: adminToken });
  assert.equal(reopenedProj.data.project.progress, 0);

  // Deleting project deletes its tasks
  const delProj = await api(`/projects/${projectId}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(delProj.status, 200);
  assert.equal(delProj.data.deletedTasksCount, 2);
});

test('Phase 4: Admin & Employee dashboard metrics match DB and record activity logs', async () => {
  const adminDash = await api('/dashboard/admin', { token: adminToken });
  assert.equal(adminDash.status, 200);
  assert.equal(adminDash.data.totalEmployees, 5);
  assert.equal(adminDash.data.activeEmployees, 4);
  assert.equal(adminDash.data.totalProjects, 4);
  assert.equal(
    adminDash.data.pendingTasks +
      adminDash.data.inProgressTasks +
      adminDash.data.completedTasks,
    20
  );
  assert.ok(adminDash.data.overdueTasks >= 2);
  assert.equal(adminDash.data.projectProgress.length, 4);
  assert.ok(adminDash.data.recentActivity.length > 0);

  // Employee cannot access admin dashboard
  const forbiddenAdminDash = await api('/dashboard/admin', { token: employeeToken });
  assert.equal(forbiddenAdminDash.status, 403);

  const empDash = await api('/dashboard/employee', { token: employeeToken });
  assert.equal(empDash.status, 200);
  assert.ok(empDash.data.assignedProjects.length > 0);
  assert.equal(
    empDash.data.pending + empDash.data.inProgress + empDash.data.completed,
    empDash.data.totalTasks
  );

  const activityRes = await api('/dashboard/activity', { token: adminToken });
  assert.equal(activityRes.status, 200);
  assert.ok(activityRes.data.logs.length > 0);
});

test('Phase 9: Admin can export employee Excel report while employees get 403', async () => {
  const empRes = await fetch(`${baseUrl}/users/export`, {
    headers: { Authorization: `Bearer ${employeeToken}` },
  });
  assert.equal(empRes.status, 403);

  const adminRes = await fetch(`${baseUrl}/users/export`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminRes.status, 200);
  assert.match(
    adminRes.headers.get('content-type') || '',
    /spreadsheetml\.sheet/
  );
  const buffer = await adminRes.arrayBuffer();
  assert.ok(buffer.byteLength > 1000);
});

test('Phone 10-digit validation and automatic project status transitions', async () => {
  const badPhone = await api('/users', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Bad Phone User',
      email: 'badphone@prazeon.test',
      password: 'Password123',
      phone: '12345',
    },
  });
  assert.equal(badPhone.status, 400);
  assert.match(badPhone.data.message, /10 digits/i);

  const goodPhone = await api('/users', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Good Phone User',
      email: 'goodphone@prazeon.test',
      password: 'Password123',
      phone: '9876543210',
    },
  });
  assert.equal(goodPhone.status, 201);
  const goodUserId = goodPhone.data.user._id;

  const projRes = await api('/projects', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Auto Status Project',
      deadline: new Date(Date.now() + 10 * 86400000).toISOString(),
      priority: 'High',
      status: 'Not Started',
      members: [employeeId],
    },
  });
  assert.equal(projRes.status, 201);
  assert.equal(projRes.data.project.status, 'Not Started');
  const projectId = projRes.data.project._id;

  const taskRes = await api('/tasks', {
    method: 'POST',
    token: adminToken,
    body: {
      title: 'Single Task',
      project: projectId,
      assignedTo: employeeId,
      priority: 'High',
    },
  });
  assert.equal(taskRes.status, 201);
  const taskId = taskRes.data.task._id;

  // Starting task moves project from Not Started -> Active
  await api(`/tasks/${taskId}/status`, {
    method: 'PATCH',
    token: employeeToken,
    body: { status: 'In Progress' },
  });
  const activeProj = await api(`/projects/${projectId}`, { token: employeeToken });
  assert.equal(activeProj.data.project.status, 'Active');

  // Completing all tasks moves project -> Completed
  await api(`/tasks/${taskId}/status`, {
    method: 'PATCH',
    token: employeeToken,
    body: { status: 'Completed', remarks: 'Done' },
  });
  const completedProj = await api(`/projects/${projectId}`, { token: employeeToken });
  assert.equal(completedProj.data.project.status, 'Completed');
  assert.equal(completedProj.data.project.progress, 100);

  // Reopening the only task to Pending moves project back -> Not Started
  await api(`/tasks/${taskId}/status`, {
    method: 'PATCH',
    token: employeeToken,
    body: { status: 'Pending' },
  });
  const reopenedProj = await api(`/projects/${projectId}`, { token: employeeToken });
  assert.equal(reopenedProj.data.project.status, 'Not Started');

  // Stale incomplete project (>7 days old) transitions to On Hold
  const ProjectModel = mongoose.models.Project;
  const TaskModel = mongoose.models.Task;
  const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
  await ProjectModel.updateOne(
    { _id: projectId },
    { $set: { updatedAt: tenDaysAgo } },
    { timestamps: false }
  );
  await TaskModel.updateOne(
    { _id: taskId },
    { $set: { updatedAt: tenDaysAgo } },
    { timestamps: false }
  );
  const staleProj = await api(`/projects/${projectId}`, { token: employeeToken });
  assert.equal(staleProj.data.project.status, 'On Hold');

  await api(`/projects/${projectId}`, { method: 'DELETE', token: adminToken });
  await api(`/users/${goodUserId}`, { method: 'DELETE', token: adminToken });
});

test('Portal-specific login enforcement and admin forgot-password reset', async () => {
  // Admin cannot log in under employee portal
  const adminInEmp = await api('/auth/login', {
    method: 'POST',
    body: { email: 'admin@prazeon.test', password: 'Admin@123', role: 'employee' },
  });
  assert.equal(adminInEmp.status, 403);

  // Employee cannot log in under admin portal
  const empInAdmin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'rahul@prazeon.test', password: 'Employee@123', role: 'admin' },
  });
  assert.equal(empInAdmin.status, 403);

  // Employee cannot use admin forgot-password
  const empReset = await api('/auth/admin-forgot-password', {
    method: 'POST',
    body: { email: 'rahul@prazeon.test', phone: '9876511101', newPassword: 'NewPass@123' },
  });
  assert.equal(empReset.status, 403);

  // Wrong phone rejected for admin reset
  const wrongPhoneReset = await api('/auth/admin-forgot-password', {
    method: 'POST',
    body: { email: 'admin@prazeon.test', phone: '1111111111', newPassword: 'NewPass@123' },
  });
  assert.equal(wrongPhoneReset.status, 400);

  // Valid admin reset updates password and allows login
  const validReset = await api('/auth/admin-forgot-password', {
    method: 'POST',
    body: { email: 'admin@prazeon.test', phone: '9876500001', newPassword: 'NewAdmin@123' },
  });
  assert.equal(validReset.status, 200);

  const loginNew = await api('/auth/login', {
    method: 'POST',
    body: { email: 'admin@prazeon.test', password: 'NewAdmin@123', role: 'admin' },
  });
  assert.equal(loginNew.status, 200);

  // Restore original password for test cleanliness
  await api('/auth/admin-forgot-password', {
    method: 'POST',
    body: { email: 'admin@prazeon.test', phone: '9876500001', newPassword: 'Admin@123' },
  });
});
