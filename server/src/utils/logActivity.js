import ActivityLog from '../models/ActivityLog.js';

/**
 * Record an audit event in ActivityLog without failing the caller if logging errors.
 */
const logActivity = async ({ user, action, entityType, entityId, message }) => {
  try {
    if (!user) return;
    await ActivityLog.create({
      user,
      action,
      entityType,
      entityId,
      message,
    });
  } catch (error) {
    console.error('Activity log error:', error.message);
  }
};

export default logActivity;
