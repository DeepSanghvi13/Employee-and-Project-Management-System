import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, CheckSquare, Clock, CheckCircle2, Calendar, ArrowRight } from 'lucide-react';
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

  if (loading) return <Loader label="Loading your dashboard..." />;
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
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-500">
            Track your assigned projects, upcoming deadlines, and active tasks.
          </p>
        </div>
        <Link
          to="/employee/tasks"
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors self-start sm:self-auto"
        >
          Update My Tasks
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Assigned Projects"
          value={data.assignedProjects.length}
          subtitle="Active memberships"
          icon={FolderKanban}
          accent="indigo"
        />
        <StatCard
          title="Total Tasks"
          value={data.totalTasks}
          subtitle={`${data.inProgress} in progress`}
          icon={CheckSquare}
          accent="blue"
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
          subtitle="Finished with remarks"
          icon={CheckCircle2}
          accent="emerald"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Assigned Projects */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">My Assigned Projects</h2>
            <Link
              to="/employee/projects"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all
            </Link>
          </div>
          {data.assignedProjects.length === 0 ? (
            <EmptyState
              title="No projects assigned"
              description="You will see projects here once an admin assigns you."
            />
          ) : (
            <div className="space-y-4">
              {data.assignedProjects.map((proj) => (
                <div
                  key={proj._id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-sm text-slate-900">{proj.name}</p>
                    <StatusBadge status={proj.status} />
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${proj.progress}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-700">{proj.progress}%</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                    <PriorityBadge priority={proj.priority} />
                    <span>Due: {formatDate(proj.deadline)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Deadlines */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Upcoming Task Deadlines</h2>
            <Link
              to="/employee/tasks"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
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
            <div className="space-y-3">
              {data.upcomingDeadlines.map((t) => {
                const overdue = isOverdue(t.deadline, t.status);
                return (
                  <div
                    key={t._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{t.title}</p>
                      <p className="text-xs text-slate-500">{t.project?.name || 'Project'}</p>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <StatusBadge status={t.status} />
                      <p
                        className={`flex items-center justify-end gap-1 text-xs ${
                          overdue ? 'font-semibold text-red-600' : 'text-slate-500'
                        }`}
                      >
                        <Calendar className="h-3 w-3" />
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
