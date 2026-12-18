import { useCallback, useEffect, useState } from 'react';
import { Search, CheckCircle2, MessageSquareText } from 'lucide-react';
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

  // Remarks modal when marking a task as Completed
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
      toast.success(`Task moved to ${nextStatus}.`);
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
      toast.success('Task marked as Completed with remarks!');
      setCompletingTask(null);
    } catch (err) {
      setRemarksError(err.response?.data?.message || 'Failed to complete task.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Tasks</h1>
        <p className="text-sm text-slate-500">
          Update task progress and submit completion remarks when finishing a task.
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your tasks..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by task status"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
        <div className="space-y-4">
          {tasks.map((task) => {
            const overdue = isOverdue(task.deadline, task.status);
            return (
              <div
                key={task._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-slate-900">{task.title}</h2>
                      <PriorityBadge priority={task.priority} />
                      <StatusBadge status={task.status} />
                    </div>
                    <p className="text-xs font-medium text-indigo-600">
                      Project: {task.project?.name || '—'}
                    </p>
                    {task.description && (
                      <p className="text-sm text-slate-600">{task.description}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500">
                      <span className={overdue ? 'font-semibold text-red-600' : ''}>
                        Deadline: {formatDate(task.deadline)} {overdue ? '(Overdue)' : ''}
                      </span>
                      {task.completedAt && (
                        <span className="text-emerald-700 font-medium">
                          Completed: {formatDateTime(task.completedAt)}
                        </span>
                      )}
                    </div>

                    {task.remarks && (
                      <div className="mt-2 flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 border border-slate-100">
                        <MessageSquareText className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
                        <span>
                          <strong className="font-semibold">Remarks:</strong> {task.remarks}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Change status for ${task.title}`}
                      value={task.status}
                      disabled={updatingId === task._id}
                      onChange={(e) => handleStatusSelect(task, e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50"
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

      {/* Completion Remarks Modal */}
      <Modal
        isOpen={Boolean(completingTask)}
        onClose={() => setCompletingTask(null)}
        title="Submit Completion Remarks"
      >
        <form onSubmit={handleCompleteSubmit} className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-3.5 text-sm text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
            <div>
              <p className="font-semibold">{completingTask?.title}</p>
              <p className="text-xs text-emerald-700 mt-0.5">
                Provide brief completion notes before marking this task Completed.
              </p>
            </div>
          </div>

          {remarksError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 border border-red-200">
              {remarksError}
            </p>
          )}

          <div>
            <label htmlFor="completion-remarks" className="block text-sm font-medium text-slate-700">
              Completion Remarks *
            </label>
            <textarea
              id="completion-remarks"
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Summarize what you implemented, tested, or delivered..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCompletingTask(null)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updatingId === completingTask?._id}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {updatingId === completingTask?._id ? 'Submitting...' : 'Mark Completed'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
