import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Play, CheckCircle2 } from 'lucide-react';
import api from '../../api/axios.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, isOverdue } from '../../utils/formatDate.js';
import Loader from '../../components/Loader.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import PriorityBadge from '../../components/PriorityBadge.jsx';
import Modal from '../../components/Modal.jsx';

export default function EmployeeProjectDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const [completingTask, setCompletingTask] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [remarksError, setRemarksError] = useState('');

  const fetchDetails = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/projects/${id}`);
      setProject(data.project);
      setTasks(data.tasks || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load project details.');
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const handleStartTask = async (task) => {
    setUpdatingId(task._id);
    try {
      await api.patch(`/tasks/${task._id}/status`, { status: 'In Progress' });
      toast.success(`Started "${task.title}".`);
      fetchDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start task.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCompleteSubmit = async (e) => {
    e.preventDefault();
    if (!completingTask) return;
    const trimmed = remarks.trim();
    if (!trimmed) {
      setRemarksError('Please enter completion remarks before marking Completed.');
      return;
    }

    setUpdatingId(completingTask._id);
    try {
      await api.patch(`/tasks/${completingTask._id}/status`, {
        status: 'Completed',
        remarks: trimmed,
      });
      toast.success('Task marked as Completed!');
      setCompletingTask(null);
      fetchDetails();
    } catch (err) {
      setRemarksError(err.response?.data?.message || 'Failed to complete task.');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <Loader label="Loading project details..." />;
  if (!project) {
    return (
      <EmptyState
        title="Project not found"
        description="You may not have access to this project."
      />
    );
  }

  const overdueProject = isOverdue(project.deadline, project.status);

  return (
    <div className="space-y-5">
      <Link
        to="/employee/projects"
        className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Projects
      </Link>

      {/* Project Summary Card */}
      <div className="rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
                {project.name}
              </h1>
              <PriorityBadge priority={project.priority} />
              <StatusBadge status={project.status} />
            </div>
            <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-300">
              {project.description || 'No description provided.'}
            </p>
          </div>
          <span
            className={`text-sm shrink-0 ${
              overdueProject
                ? 'font-medium text-red-600 dark:text-red-400'
                : 'text-gray-600 dark:text-gray-400'
            }`}
          >
            Deadline: {formatDate(project.deadline)} {overdueProject ? '(Overdue)' : ''}
          </span>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-gray-600 dark:text-gray-400">
              Progress ({project.completedTasks}/{project.totalTasks} tasks completed)
            </span>
            <span className="font-semibold text-gray-900 dark:text-white">
              {project.progress}%
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div
              className="h-full rounded-full bg-blue-600"
              style={{ width: `${project.progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Team Members */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
          Project Members ({project.members?.length || 0})
        </h2>
        {project.members?.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No members assigned yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {project.members.map((m) => (
              <span
                key={m._id}
                className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 px-3 py-1 text-xs text-gray-700 dark:border-gray-700 dark:text-gray-200"
              >
                <span className="font-medium">{m.name}</span>
                {m.department && (
                  <span className="text-gray-400 dark:text-gray-500">({m.department})</span>
                )}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Project Tasks */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">
          Project Tasks ({tasks.length})
        </h2>

        {tasks.length === 0 ? (
          <EmptyState
            title="No tasks in this project"
            description="No tasks have been created for this project yet."
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800 text-left text-sm">
                <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs uppercase text-gray-500 dark:text-gray-400">
                  <tr>
                    <th className="px-4 py-2.5">Task</th>
                    <th className="px-4 py-2.5">Assignee</th>
                    <th className="px-4 py-2.5">Priority</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Deadline</th>
                    <th className="px-4 py-2.5">Remarks</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {tasks.map((t) => {
                    const overdue = isOverdue(t.deadline, t.status);
                    const isMine = t.assignedTo?._id === user?._id;
                    return (
                      <tr key={t._id}>
                        <td className="px-4 py-2.5 font-medium text-gray-900 dark:text-white">
                          {t.title}
                        </td>
                        <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">
                          {t.assignedTo?.name || '—'}
                          {isMine && (
                            <span className="ml-1.5 text-xs text-blue-600 dark:text-blue-400">
                              (You)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <PriorityBadge priority={t.priority} />
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge status={t.status} />
                        </td>
                        <td
                          className={`px-4 py-2.5 ${
                            overdue
                              ? 'font-medium text-red-600 dark:text-red-400'
                              : 'text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          {formatDate(t.deadline)}
                        </td>
                        <td className="px-4 py-2.5 text-gray-500 dark:text-gray-400 max-w-xs truncate">
                          {t.remarks || '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          {isMine && t.status === 'Pending' && (
                            <button
                              type="button"
                              disabled={updatingId === t._id}
                              onClick={() => handleStartTask(t)}
                              className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                              <Play className="h-3 w-3" />
                              Start Task
                            </button>
                          )}
                          {isMine && t.status === 'In Progress' && (
                            <button
                              type="button"
                              disabled={updatingId === t._id}
                              onClick={() => {
                                setCompletingTask(t);
                                setRemarks(t.remarks || '');
                                setRemarksError('');
                              }}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Complete
                            </button>
                          )}
                          {(!isMine || t.status === 'Completed') && (
                            <span className="text-xs text-gray-400 dark:text-gray-500">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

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
              htmlFor="project-task-remarks"
              className="block text-sm font-medium text-gray-700 dark:text-gray-200"
            >
              Remarks *
            </label>
            <textarea
              id="project-task-remarks"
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
