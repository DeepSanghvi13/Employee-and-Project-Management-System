# Database Schema & Business Rules

This document describes the MongoDB collections modeled with Mongoose in `server/src/models/`.

## Collections

### 1. `users` (`User.js`)
| Field | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `name` | String | Required, trimmed | Display name |
| `email` | String | Required, unique, lowercase, trimmed | Unique index |
| `password` | String | Required, min 6 chars, `select: false` | Hashed with `bcryptjs` in `pre('save')` hook; stripped in `toJSON` |
| `role` | String | Enum `['admin', 'employee']`, default `'employee'` | Controls RBAC |
| `department` | String | Default `''` | Used for filtering |
| `designation` | String | Default `''` | Job title |
| `phone` | String | Default `''` | Contact number |
| `isActive` | Boolean | Default `true` | Inactive users are rejected on login & `protect` |
| `createdAt` / `updatedAt` | Date | Mongoose `timestamps: true` | Audit timestamps |

### 2. `projects` (`Project.js`)
| Field | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `name` | String | Required, trimmed | Project title |
| `description` | String | Default `''` | Summary |
| `deadline` | Date | Required | Target due date |
| `priority` | String | Enum `['Low', 'Medium', 'High']`, default `'Medium'` | |
| `status` | String | Enum `['Not Started', 'Active', 'On Hold', 'Completed']`, default `'Not Started'` | |
| `members` | `[ObjectId]` | Ref `'User'` | Assigned employees |
| `createdBy` | ObjectId | Ref `'User'` | Admin who created the project |
| `createdAt` / `updatedAt` | Date | Mongoose `timestamps: true` | |

> **Computed Progress**: `progress` is **not stored**. API endpoints compute `Math.round((completedTasks / totalTasks) * 100)` using a MongoDB aggregation pipeline on `tasks` (`0` if `totalTasks === 0`).

### 3. `tasks` (`Task.js`)
| Field | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `title` | String | Required, trimmed | Task title |
| `description` | String | Default `''` | Details |
| `project` | ObjectId | Ref `'Project'`, required | Indexed (`{ project: 1 }`) |
| `assignedTo` | ObjectId | Ref `'User'`, required | Indexed (`{ assignedTo: 1 }`) |
| `deadline` | Date | Optional | Used for overdue calculations |
| `priority` | String | Enum `['Low', 'Medium', 'High']`, default `'Medium'` | |
| `status` | String | Enum `['Pending', 'In Progress', 'Completed']`, default `'Pending'` | Indexed (`{ status: 1 }`) |
| `remarks` | String | Default `''` | Required when status becomes `Completed` |
| `completedAt` | Date | Default `null` | Set on `Completed`, cleared when moved back |
| `createdBy` | ObjectId | Ref `'User'` | Admin creator |
| `createdAt` / `updatedAt` | Date | Mongoose `timestamps: true` | |

### 4. `activitylogs` (`ActivityLog.js`)
| Field | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `user` | ObjectId | Ref `'User'`, required | Actor |
| `action` | String | Required | `CREATE`, `UPDATE`, `DELETE`, `STATUS_CHANGE` |
| `entityType` | String | Required | `User`, `Project`, `Task` |
| `entityId` | ObjectId | Optional | Target document ID |
| `message` | String | Required | Human-readable summary |
| `createdAt` / `updatedAt` | Date | Mongoose `timestamps: true` | Indexed (`{ createdAt: -1 }`) |

---

## Key Business Rules
1. **Inactive Users**: Deactivated accounts (`isActive: false`) receive `403` on login and `401` on protected API requests.
2. **Admin Self-Protection**: Admins cannot deactivate or delete their own account.
3. **Safe Employee Deletion**: Deleting an employee who still has `Pending` or `In Progress` tasks is blocked (`400`) with a message recommending deactivation.
4. **Cascade Project Delete**: Deleting a project deletes all tasks belonging to that project.
5. **Auto Project Membership**: Assigning a task to an employee automatically adds that employee to `project.members` if missing (`$addToSet`).
6. **Completion Remarks & Timestamp**: Setting a task's status to `Completed` requires non-empty `remarks` and sets `completedAt`. Moving a task back to `Pending` or `In Progress` clears `completedAt`.

## Sample Seed Data (`npm run seed`)
- **6 Users**: 1 Admin (`admin@prazeon.test`), 4 Active Employees across Engineering/Design/QA, and 1 Inactive Employee (`karan@prazeon.test`).
- **4 Projects**: Varied priorities (`High`, `Medium`, `Low`), statuses (`Active`, `On Hold`, `Completed`), and deadlines.
- **20 Tasks**: Distributed across all 4 projects, covering `Pending`, `In Progress`, `Completed` (with remarks), and overdue deadlines.
- **4 Activity Logs**: Initial audit trail entries.
