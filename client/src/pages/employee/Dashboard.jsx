import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, CheckSquare, Clock, CheckCircle2 } from 'lucide-react';
import api from '../../api/axios.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import StatCard from '../../components/StatCard.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import PriorityBadge from '../../components/PriorityBadge.jsx';
import Loader from '../../components/Loader.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { formatDate, isOverdue } from '../../utils/formatDate.js';

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/dashboard/employee');
        setData(res.data);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load dashboard.');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, [toast]);

  if (loading) return <Loader label="Loading dashboard..." />;
  if (!data) {
    return (
      <EmptyState
        title="Dashboard unavailable"
        description="Unable to load your workspace summary."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
            Welcome, {user?.name}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Your assigned projects, tasks, and deadlines.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/employee/projects"
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            <FolderKanban className="h-4 w-4" />
            My Projects
          </Link>
          <Link
            to="/employee/tasks"
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            My Tasks
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Assigned Projects"
          value={data.assignedProjects.length}
          subtitle="Active memberships"
          icon={FolderKanban}
          accent="blue"
        />
        <StatCard
          title="Total Tasks"
          value={data.totalTasks}
          subtitle={`${data.inProgress} in progress`}
          icon={CheckSquare}
          accent="gray"
        />
        <StatCard
          title="Pending Tasks"
          value={data.pending}
          subtitle="Awaiting start"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Completed Tasks"
          value={data.completed}
          subtitle="Finished"
          icon={CheckCircle2}
          accent="emerald"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">My Projects</h2>
            <Link
              to="/employee/projects"
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              View all
            </Link>
          </div>
          {data.assignedProjects.length === 0 ? (
            <EmptyState
              title="No projects assigned"
              description="Projects assigned to you will appear here."
            />
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {data.assignedProjects.map((proj) => (
                <div key={proj._id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/employee/projects/${proj._id}`}
                      className="text-sm font-medium text-gray-900 hover:text-blue-600 dark:text-gray-100 dark:hover:text-blue-400"
                    >
                      {proj.name}
                    </Link>
                    <StatusBadge status={proj.status} />
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${proj.progress}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                      {proj.progress}%
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <PriorityBadge priority={proj.priority} />
                    <span>Due: {formatDate(proj.deadline)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              Upcoming Deadlines
            </h2>
            <Link
              to="/employee/tasks"
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Go to tasks
            </Link>
          </div>
          {data.upcomingDeadlines.length === 0 ? (
            <EmptyState
              title="No open deadlines"
              description="All your deadline-bound tasks are completed."
            />
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {data.upcomingDeadlines.map((t) => {
                const overdue = isOverdue(t.deadline, t.status);
                return (
                  <div
                    key={t._id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                        {t.title}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {t.project?.name || 'Project'}
                      </p>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <StatusBadge status={t.status} />
                      <p
                        className={`text-xs ${overdue
                          ? 'font-medium text-red-600 dark:text-red-400'
                          : 'text-gray-500 dark:text-gray-400'
                          }`}
                      >
                        {formatDate(t.deadline)} {overdue ? '(Overdue)' : ''}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
