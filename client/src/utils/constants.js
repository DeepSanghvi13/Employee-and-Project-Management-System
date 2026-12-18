export const TASK_STATUSES = ['Pending', 'In Progress', 'Completed'];
export const PROJECT_STATUSES = ['Not Started', 'Active', 'On Hold', 'Completed'];
export const PRIORITIES = ['Low', 'Medium', 'High'];

export const STATUS_BADGE_CLASSES = {
  Pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  'In Progress': 'bg-blue-50 text-blue-700 ring-blue-600/20',
  Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  'Not Started': 'bg-slate-100 text-slate-700 ring-slate-500/20',
  Active: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  'On Hold': 'bg-amber-50 text-amber-700 ring-amber-600/20',
};

export const PRIORITY_BADGE_CLASSES = {
  High: 'bg-red-50 text-red-700 ring-red-600/20',
  Medium: 'bg-orange-50 text-orange-700 ring-orange-600/20',
  Low: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};
