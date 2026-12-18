import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../../api/axios.js';
import Loader from '../../components/Loader.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import PriorityBadge from '../../components/PriorityBadge.jsx';
import { formatDate } from '../../utils/formatDate.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function EmployeeProfile() {
  const { id } = useParams();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await api.get(`/users/${id}`);
        setProfile(data);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load employee profile.');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [id, toast]);

  if (loading) return <Loader label="Loading employee profile..." />;
  if (!profile?.user) {
    return <EmptyState title="Employee not found" description="Unable to load this profile." />;
  }

  const { user, projects = [], tasks = [] } = profile;

  return (
    <div className="space-y-5">
      <Link
        to="/admin/employees"
        className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-blue-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Employees
      </Link>

      <div className="rounded-lg border border-gray-200 bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-semibold text-gray-900">{user.name}</h1>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                  user.isActive
                    ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                    : 'bg-red-50 text-red-700 ring-red-600/20'
                }`}
              >
                {user.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-500 capitalize">
              {user.designation || 'Team Member'} • {user.role}
            </p>
          </div>
          <div className="text-sm text-gray-600">
            {projects.length} projects • {tasks.length} tasks
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-gray-100 pt-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div>
            <p className="text-xs text-gray-500">Email</p>
            <p className="text-gray-800 truncate">{user.email}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Phone</p>
            <p className="text-gray-800">{user.phone || 'Not provided'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Department</p>
            <p className="text-gray-800">{user.department || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Joined</p>
            <p className="text-gray-800">{formatDate(user.createdAt)}</p>
          </div>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-gray-900">Assigned Projects</h2>
        {projects.length === 0 ? (
          <EmptyState title="No assigned projects" description="Not assigned to any projects yet." />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {projects.map((p) => (
              <Link
                key={p._id}
                to={`/admin/projects/${p._id}`}
                className="rounded-lg border border-gray-200 bg-white p-4 hover:border-blue-400"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-medium text-gray-900">{p.name}</h3>
                  <StatusBadge status={p.status} />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                  <PriorityBadge priority={p.priority} />
                  <span>Deadline: {formatDate(p.deadline)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-gray-900">Assigned Tasks</h2>
        {tasks.length === 0 ? (
          <EmptyState title="No assigned tasks" description="No tasks assigned yet." />
        ) : (
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-2.5">Task</th>
                    <th className="px-4 py-2.5">Project</th>
                    <th className="px-4 py-2.5">Priority</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Deadline</th>
                    <th className="px-4 py-2.5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {tasks.map((t) => (
                    <tr key={t._id}>
                      <td className="px-4 py-2.5 font-medium text-gray-900">{t.title}</td>
                      <td className="px-4 py-2.5 text-gray-600">{t.project?.name || '—'}</td>
                      <td className="px-4 py-2.5">
                        <PriorityBadge priority={t.priority} />
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="px-4 py-2.5 text-gray-600">{formatDate(t.deadline)}</td>
                      <td className="px-4 py-2.5 text-gray-500 max-w-xs truncate">
                        {t.remarks || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
