import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, Building2, Briefcase, Calendar } from 'lucide-react';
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
    <div className="space-y-6">
      <Link
        to="/admin/employees"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Employees
      </Link>

      {/* Profile Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">{user.name}</h1>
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
            <p className="mt-1 text-sm text-slate-500 capitalize">
              {user.designation || 'Team Member'} • {user.role}
            </p>
          </div>
          <div className="flex gap-4 text-center">
            <div className="rounded-xl bg-slate-50 px-4 py-2 border border-slate-100">
              <p className="text-lg font-bold text-slate-900">{projects.length}</p>
              <p className="text-xs text-slate-500">Projects</p>
            </div>
            <div className="rounded-xl bg-slate-50 px-4 py-2 border border-slate-100">
              <p className="text-lg font-bold text-slate-900">{tasks.length}</p>
              <p className="text-xs text-slate-500">Tasks</p>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div className="flex items-center gap-2.5 text-slate-600">
            <Mail className="h-4 w-4 text-slate-400" />
            <span className="truncate">{user.email}</span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-600">
            <Phone className="h-4 w-4 text-slate-400" />
            <span>{user.phone || 'Not provided'}</span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-600">
            <Building2 className="h-4 w-4 text-slate-400" />
            <span>{user.department || 'No department'}</span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-600">
            <Calendar className="h-4 w-4 text-slate-400" />
            <span>Joined {formatDate(user.createdAt)}</span>
          </div>
        </div>
      </div>

      {/* Assigned Projects */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-indigo-600" />
          Assigned Projects
        </h2>
        {projects.length === 0 ? (
          <EmptyState title="No assigned projects" description="This employee is not on any projects yet." />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {projects.map((p) => (
              <Link
                key={p._id}
                to={`/admin/projects/${p._id}`}
                className="rounded-xl border border-slate-200 bg-white p-4 hover:border-indigo-300 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-slate-900">{p.name}</h3>
                  <StatusBadge status={p.status} />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <PriorityBadge priority={p.priority} />
                  <span>Deadline: {formatDate(p.deadline)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Assigned Tasks */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Assigned Tasks</h2>
        {tasks.length === 0 ? (
          <EmptyState title="No assigned tasks" description="No tasks have been assigned to this employee." />
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Task</th>
                    <th className="px-4 py-3">Project</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Deadline</th>
                    <th className="px-4 py-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tasks.map((t) => (
                    <tr key={t._id}>
                      <td className="px-4 py-3 font-medium text-slate-900">{t.title}</td>
                      <td className="px-4 py-3 text-slate-600">{t.project?.name || '—'}</td>
                      <td className="px-4 py-3">
                        <PriorityBadge priority={t.priority} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="px-4 py-3 text-slate-600">{formatDate(t.deadline)}</td>
                      <td className="px-4 py-3 text-slate-500 max-w-xs truncate">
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
