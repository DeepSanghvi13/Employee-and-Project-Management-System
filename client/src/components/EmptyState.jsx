import { Inbox } from 'lucide-react';

export default function EmptyState({
  title = 'No data found',
  description = 'Try adjusting your filters or create a new record.',
  icon: Icon = Inbox,
  action = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-white py-10 px-4 text-center dark:border-gray-700 dark:bg-gray-900">
      <Icon className="h-8 w-8 text-gray-400 dark:text-gray-500" />
      <h3 className="mt-3 text-sm font-medium text-gray-900 dark:text-gray-100">{title}</h3>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
