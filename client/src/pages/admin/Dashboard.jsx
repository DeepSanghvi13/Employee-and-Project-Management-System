import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FolderKanban,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Plus,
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
import { useTheme } from '../../context/ThemeContext.jsx';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const { isDark } = useTheme();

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

  const totalTasks = data.pendingTasks + data.inProgressTasks + data.completedTasks;
  const completionRate = totalTasks > 0 ? Math.round((data.completedTasks / totalTasks) * 100) : 0;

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

  const tooltipStyle = {
    backgroundColor: isDark ? '#111827' : '#ffffff',
    borderColor: isDark ? '#374151' : '#e5e7eb',
    color: isDark ? '#f3f4f6' : '#111827',
    borderRadius: '0.5rem',
    fontSize: '0.75rem',
  };

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
            Admin Dashboard
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Live overview of team activity, project health, and task completion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/tasks"
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            View Tasks
          </Link>

          <Link
            to="/admin/projects"
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            <Plus className="h-4 w-4" />
            Projects
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Employees"
          value={data.totalEmployees}
          subtitle={`${data.activeEmployees} active`}
          icon={Users}
          accent="blue"
        />
        <StatCard
          title="Total Projects"
          value={data.totalProjects}
          subtitle="Across all statuses"
          icon={FolderKanban}
          accent="gray"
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
              : 'No overdue tasks'
          }
          icon={data.overdueTasks > 0 ? AlertTriangle : CheckCircle2}
          accent={data.overdueTasks > 0 ? 'red' : 'emerald'}
        />
      </div>

      {/* Overall Task Completion Strip */}
      <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              Overall Task Completion
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {data.completedTasks} of {totalTasks} total tasks completed ({completionRate}%)
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <span className="rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              Pending: {data.pendingTasks}
            </span>
            <span className="rounded-full bg-blue-50 px-2.5 py-1 font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              In Progress: {data.inProgressTasks}
            </span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              Completed: {data.completedTasks}
            </span>
            <span className="rounded-full bg-red-50 px-2.5 py-1 font-medium text-red-700 dark:bg-red-950/60 dark:text-red-300">
              Overdue: {data.overdueTasks}
            </span>
          </div>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-300"
            style={{ width: `${completionRate}%` }}
          />
        </div>
      </section>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">
            Tasks by Status
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
            Current workload distribution
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={taskChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {taskChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs text-gray-600 dark:text-gray-300">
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

        <section className="rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">
            Projects by Priority
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
            Breakdown across High, Medium, and Low priority
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={priorityChartData}
                margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? '#1f2937' : '#e5e7eb'}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: isDark ? '#9ca3af' : '#4b5563' }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: isDark ? '#9ca3af' : '#4b5563' }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar
                  dataKey="count"
                  name="Projects"
                  fill={isDark ? '#3b82f6' : '#2563eb'}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Project Progress + Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="lg:col-span-2 rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              Project Progress Overview
            </h2>
            <Link
              to="/admin/projects"
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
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
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {data.projectProgress.map((proj) => {
                const overdue = isOverdue(proj.deadline, proj.status);
                return (
                  <div key={proj.id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={`/admin/projects/${proj.id}`}
                        className="text-sm font-medium text-gray-900 hover:text-blue-600 dark:text-gray-100 dark:hover:text-blue-400"
                      >
                        {proj.name}
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <PriorityBadge priority={proj.priority} />
                        <StatusBadge status={proj.status} />
                      </div>
                    </div>

                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all duration-300"
                          style={{ width: `${proj.progress}%` }}
                        />
                      </div>
                      <span className="w-10 text-right text-xs font-medium text-gray-700 dark:text-gray-300">
                        {proj.progress}%
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span>
                        {proj.completedTasks}/{proj.totalTasks} tasks completed
                      </span>
                      <span
                        className={
                          overdue ? 'font-medium text-red-600 dark:text-red-400' : ''
                        }
                      >
                        Due: {formatDate(proj.deadline)} {overdue ? '(Overdue)' : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-gray-400" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                Recent Activity
              </h2>
            </div>
            <Link
              to="/admin/activity"
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              See all
            </Link>
          </div>

          {data.recentActivity.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 py-6 text-center">
              No recent activity.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {data.recentActivity.map((item) => (
                <li key={item._id} className="py-2.5 first:pt-0 last:pb-0 text-sm">
                  <p className="text-gray-700 dark:text-gray-300">{item.message}</p>
                  <p className="mt-0.5 text-xs text-gray-400 dark:text-gray-500">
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
