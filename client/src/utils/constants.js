export const TASK_STATUSES = ['Pending', 'In Progress', 'Completed'];
export const PROJECT_STATUSES = ['Not Started', 'Active', 'On Hold', 'Completed'];
export const PRIORITIES = ['Low', 'Medium', 'High'];

export const STATUS_BADGE_CLASSES = {
  Pending:
    'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-500/30',
  'In Progress':
    'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-500/30',
  Completed:
    'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-500/30',
  'Not Started':
    'bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-600/40',
  Active:
    'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-500/30',
  'On Hold':
    'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-500/30',
};

export const PRIORITY_BADGE_CLASSES = {
  High: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-950/60 dark:text-red-300 dark:ring-red-500/30',
  Medium:
    'bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-950/60 dark:text-orange-300 dark:ring-orange-500/30',
  Low: 'bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-600/40',
};
