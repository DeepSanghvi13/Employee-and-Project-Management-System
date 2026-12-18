import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FolderKanban,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import api from '../../api/axios.js';
import StatCard from '../../components/StatCard.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import PriorityBadge from '../../components/PriorityBadge.jsx';
import Loader from '../../components/Loader.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { formatDate, formatDateTime, isOverdue } from '../../utils/formatDate.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/dashboard/admin');
        setData(res.data);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, [toast]);

  if (loading) return <Loader label="Loading admin dashboard..." />;
  if (!data) {
    return (
      <EmptyState
        title="Dashboard unavailable"
        description="Could not retrieve dashboard metrics from the server."
      />
    );
  }

  const taskChartData = [
    { name: 'Pending', value: data.pendingTasks, color: '#f59e0b' },
    { name: 'In Progress', value: data.inProgressTasks, color: '#3b82f6' },
    { name: 'Completed', value: data.completedTasks, color: '#10b981' },
  ];

  const priorityChartData = [
    { name: 'High', count: data.projectsByPriority?.High || 0 },
    { name: 'Medium', count: data.projectsByPriority?.Medium || 0 },
    { name: 'Low', count: data.projectsByPriority?.Low || 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">
            Organization overview across employees, projects, and tasks.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/projects"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Manage Projects
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Employees"
          value={data.totalEmployees}
          subtitle={`${data.activeEmployees} active`}
          icon={Users}
          accent="indigo"
        />
        <StatCard
          title="Total Projects"
          value={data.totalProjects}
          subtitle="Across all statuses"
          icon={FolderKanban}
          accent="blue"
        />
        <StatCard
          title="Pending Tasks"
          value={data.pendingTasks}
          subtitle={`${data.inProgressTasks} in progress`}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Completed Tasks"
          value={data.completedTasks}
          subtitle={
            data.overdueTasks > 0
              ? `${data.overdueTasks} overdue task(s)`
              : 'All deadlines on track'
          }
          icon={data.overdueTasks > 0 ? AlertTriangle : CheckCircle2}
          accent={data.overdueTasks > 0 ? 'red' : 'emerald'}
        />
      </div>

      {/* Analytics Charts (Recharts) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">Tasks by Status</h2>
          <p className="text-xs text-slate-500 mb-4">Distribution across all assigned tasks</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={taskChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={88}
                  paddingAngle={4}
                >
                  {taskChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs font-medium text-slate-600">
            {taskChartData.map((item) => (
              <span key={item.name} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.name}: {item.value}
              </span>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">Projects by Priority</h2>
          <p className="text-xs text-slate-500 mb-4">Current project workload breakdown</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityChartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Projects" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Project Progress Overview */}
        <section className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Project Progress Overview
              </h2>
              <p className="text-xs text-slate-500">
                Computed automatically from completed vs total project tasks
              </p>
            </div>
            <Link
              to="/admin/projects"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all
            </Link>
          </div>

          {data.projectProgress.length === 0 ? (
            <EmptyState
              title="No projects yet"
              description="Create your first project to start tracking progress."
            />
          ) : (
            <div className="space-y-4">
              {data.projectProgress.map((proj) => {
                const overdue = isOverdue(proj.deadline, proj.status);
                return (
                  <div
                    key={proj.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 hover:border-slate-200 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={`/admin/projects/${proj.id}`}
                        className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {proj.name}
                      </Link>
                      <div className="flex items-center gap-2">
                        <PriorityBadge priority={proj.priority} />
                        <StatusBadge status={proj.status} />
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                          style={{ width: `${proj.progress}%` }}
                        />
                      </div>
                      <span className="w-11 text-right text-xs font-semibold text-slate-700">
                        {proj.progress}%
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        {proj.completedTasks} / {proj.totalTasks} tasks completed
                      </span>
                      <span className={overdue ? 'font-semibold text-red-600' : ''}>
                        Due: {formatDate(proj.deadline)} {overdue ? '(Overdue)' : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Activity Feed */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Activity className="h-4.5 w-4.5 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
            </div>
            <Link
              to="/admin/activity"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              See all
            </Link>
          </div>

          {data.recentActivity.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No recent activity logged.</p>
          ) : (
            <ul className="space-y-4">
              {data.recentActivity.map((item) => (
                <li
                  key={item._id}
                  className="relative border-l-2 border-indigo-200 pl-3.5 text-sm"
                >
                  <p className="text-slate-700 leading-snug">{item.message}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {formatDateTime(item.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
