import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Play, CheckCircle2 } from 'lucide-react';
import api from '../../api/axios.js';
import { useToast } from '../../context/ToastContext.jsx';
import { PRIORITIES, TASK_STATUSES } from '../../utils/constants.js';
import { formatDate, formatDateTime, isOverdue } from '../../utils/formatDate.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import PriorityBadge from '../../components/PriorityBadge.jsx';
import Modal from '../../components/Modal.jsx';
import Loader from '../../components/Loader.jsx';
import EmptyState from '../../components/EmptyState.jsx';

export default function MyTasks() {
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const [completingTask, setCompletingTask] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [remarksError, setRemarksError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;

      const { data } = await api.get('/tasks', { params });
      setTasks(data.tasks || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load your tasks.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, toast]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleStatusSelect = async (task, nextStatus) => {
    if (nextStatus === task.status) return;

    if (nextStatus === 'Completed') {
      setCompletingTask(task);
      setRemarks(task.remarks || '');
      setRemarksError('');
      return;
    }

    setUpdatingId(task._id);
    try {
      const { data } = await api.patch(`/tasks/${task._id}/status`, {
        status: nextStatus,
      });
      setTasks((prev) => prev.map((t) => (t._id === task._id ? data.task : t)));
      toast.success(
        nextStatus === 'In Progress'
          ? `Started "${task.title}".`
          : `Task moved to ${nextStatus}.`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCompleteSubmit = async (e) => {
    e.preventDefault();
    if (!completingTask) return;

    const trimmed = remarks.trim();
    if (!trimmed) {
      setRemarksError('Please enter completion remarks before marking this task Completed.');
      return;
    }

    setUpdatingId(completingTask._id);
    try {
      const { data } = await api.patch(`/tasks/${completingTask._id}/status`, {
        status: 'Completed',
        remarks: trimmed,
      });
      setTasks((prev) => prev.map((t) => (t._id === completingTask._id ? data.task : t)));
      toast.success('Task marked as Completed!');
      setCompletingTask(null);
    } catch (err) {
      setRemarksError(err.response?.data?.message || 'Failed to complete task.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-gray-900 dark:text-white">My Tasks</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Start pending tasks, update progress, and submit completion remarks.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your tasks..."
            className="w-full rounded-md border border-gray-300 bg-white py-1.5 pl-9 pr-3 text-sm text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by task status"
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
        >
          <option value="">All Statuses</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          aria-label="Filter by priority"
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
        >
          <option value="">All Priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <Loader label="Loading your tasks..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No tasks found"
          description="You have no tasks matching the selected filters."
        />
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => {
            const overdue = isOverdue(task.deadline, task.status);
            const busy = updatingId === task._id;
            return (
              <div
                key={task._id}
                className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                        {task.title}
                      </h2>
                      <PriorityBadge priority={task.priority} />
                      <StatusBadge status={task.status} />
                    </div>
                    <p className="text-xs text-blue-600 dark:text-blue-400">
                      Project:{' '}
                      {task.project?._id ? (
                        <Link to={`/employee/projects/${task.project._id}`} className="hover:underline">
                          {task.project.name}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </p>
                    {task.description && (
                      <p className="text-sm text-gray-600 dark:text-gray-300">{task.description}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-gray-500 dark:text-gray-400">
                      <span
                        className={
                          overdue ? 'font-medium text-red-600 dark:text-red-400' : ''
                        }
                      >
                        Deadline: {formatDate(task.deadline)} {overdue ? '(Overdue)' : ''}
                      </span>
                      {task.completedAt && (
                        <span className="text-emerald-700 dark:text-emerald-400">
                          Completed: {formatDateTime(task.completedAt)}
                        </span>
                      )}
                    </div>

                    {task.remarks && (
                      <p className="mt-2 rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-700 border border-gray-200 dark:bg-gray-800/60 dark:text-gray-200 dark:border-gray-700">
                        <strong className="font-medium">Remarks:</strong> {task.remarks}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {task.status === 'Pending' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusSelect(task, 'In Progress')}
                        className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Start Task
                      </button>
                    )}

                    {task.status === 'In Progress' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusSelect(task, 'Completed')}
                        className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Complete
                      </button>
                    )}

                    <select
                      aria-label={`Change status for ${task.title}`}
                      value={task.status}
                      disabled={busy}
                      onChange={(e) => handleStatusSelect(task, e.target.value)}
                      className="rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                    >
                      {TASK_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(completingTask)}
        onClose={() => setCompletingTask(null)}
        title="Completion Remarks"
      >
        <form onSubmit={handleCompleteSubmit} className="space-y-3.5">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Enter completion remarks for <strong>{completingTask?.title}</strong>.
          </p>

          {remarksError && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 border border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800">
              {remarksError}
            </p>
          )}

          <div>
            <label
              htmlFor="completion-remarks"
              className="block text-sm font-medium text-gray-700 dark:text-gray-200"
            >
              Remarks *
            </label>
            <textarea
              id="completion-remarks"
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Summarize what you completed..."
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setCompletingTask(null)}
              className="rounded-md border border-gray-300 bg-white px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updatingId === completingTask?._id}
              className="rounded-md bg-emerald-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {updatingId === completingTask?._id ? 'Submitting...' : 'Mark Completed'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
