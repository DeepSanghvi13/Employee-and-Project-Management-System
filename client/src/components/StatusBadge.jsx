import { STATUS_BADGE_CLASSES } from '../utils/constants.js';

export default function StatusBadge({ status }) {
  const classes =
    STATUS_BADGE_CLASSES[status] || 'bg-slate-100 text-slate-700 ring-slate-500/20';

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${classes}`}
    >
      {status}
    </span>
  );
}
