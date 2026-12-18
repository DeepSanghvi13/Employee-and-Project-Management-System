import { PRIORITY_BADGE_CLASSES } from '../utils/constants.js';

export default function PriorityBadge({ priority }) {
  const classes =
    PRIORITY_BADGE_CLASSES[priority] || 'bg-slate-100 text-slate-600 ring-slate-500/20';

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${classes}`}
    >
      {priority}
    </span>
  );
}
