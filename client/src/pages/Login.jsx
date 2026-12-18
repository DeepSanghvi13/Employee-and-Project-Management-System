import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  AlertCircle,
  Mail,
  Lock,
  ArrowRight,
  Home,
  Users,
  CheckSquare,
  Calendar,
  Settings,
  Zap,
  Flag,
  Check,
  User,
  ShieldCheck,
} from 'lucide-react';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Modal from '../components/Modal.jsx';

function AtomMark({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <g className="origin-center animate-orbit-slow">
        <ellipse
          cx="20"
          cy="20"
          rx="15"
          ry="6.5"
          transform="rotate(30 20 20)"
          stroke="url(#atomGrad)"
          strokeWidth="2.2"
        />
        <ellipse
          cx="20"
          cy="20"
          rx="15"
          ry="6.5"
          transform="rotate(-30 20 20)"
          stroke="url(#atomGrad)"
          strokeWidth="2.2"
        />
        <ellipse
          cx="20"
          cy="20"
          rx="15"
          ry="6.5"
          transform="rotate(90 20 20)"
          stroke="url(#atomGrad)"
          strokeWidth="2.2"
          strokeOpacity="0.85"
        />
      </g>
      <circle cx="20" cy="20" r="3.2" fill="#38bdf8" />
      <defs>
        <linearGradient id="atomGrad" x1="4" y1="6" x2="36" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22d3ee" />
          <stop offset="1" stopColor="#a855f7" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [roleView, setRoleView] = useState('employee');
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem('rememberedEmail') || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem('rememberedEmail'));
    } catch {
      return false;
    }
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotNote, setShowForgotNote] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetForm, setResetForm] = useState({
    email: '',
    phone: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [resetError, setResetError] = useState('');
  const [resetting, setResetting] = useState(false);

  const handleRoleSwitch = (nextRole) => {
    setRoleView(nextRole);
    setError('');
    setShowForgotNote(false);
  };

  const handleForgotClick = () => {
    setError('');
    if (roleView === 'admin') {
      setShowForgotNote(false);
      setResetForm({
        email: email.trim(),
        phone: '',
        newPassword: '',
        confirmPassword: '',
      });
      setResetError('');
      setIsResetModalOpen(true);
    } else {
      setShowForgotNote((prev) => !prev);
    }
  };

  const handleAdminResetSubmit = async (e) => {
    e.preventDefault();
    setResetError('');

    const cleanEmail = resetForm.email.trim();
    const cleanPhone = resetForm.phone.trim();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setResetError('Please enter a valid administrator email address.');
      return;
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      setResetError('Registered mobile number must be exactly 10 digits.');
      return;
    }
    if (resetForm.newPassword.length < 6) {
      setResetError('New password must be at least 6 characters long.');
      return;
    }
    if (resetForm.newPassword !== resetForm.confirmPassword) {
      setResetError('Passwords do not match.');
      return;
    }

    setResetting(true);
    try {
      const { data } = await api.post('/auth/admin-forgot-password', {
        email: cleanEmail,
        phone: cleanPhone,
        newPassword: resetForm.newPassword,
      });
      toast.success(data.message || 'Administrator password reset successfully.');
      setEmail(cleanEmail);
      setPassword('');
      setIsResetModalOpen(false);
    } catch (err) {
      setResetError(
        err.response?.data?.message || 'Unable to reset administrator password.'
      );
    } finally {
      setResetting(false);
    }
  };

  useEffect(() => {
    if (user) {
      navigate(user.role === 'admin' ? '/admin/dashboard' : '/employee/dashboard', {
        replace: true,
      });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setShowForgotNote(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (rememberMe) {
        localStorage.setItem('rememberedEmail', trimmedEmail);
      } else {
        localStorage.removeItem('rememberedEmail');
      }
      const loggedInUser = await login(trimmedEmail, password, roleView);
      toast.success(`Welcome back, ${loggedInUser.name}!`);
      navigate(
        loggedInUser.role === 'admin' ? '/admin/dashboard' : '/employee/dashboard',
        { replace: true }
      );
    } catch (err) {
      const msg = err.response
        ? err.response.data?.message || 'Invalid email or password.'
        : 'Cannot reach the backend server. Please ensure the server is running on port 5000.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Left Animated Showcase Panel */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#070C20] via-[#0B153A] to-[#191146] p-10 xl:p-14 text-white">
        {/* Subtle Tech Grid Background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(56, 189, 248, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.14) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        {/* Ambient Glow Orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/4 left-1/4 h-72 w-72 rounded-full bg-cyan-500/20 blur-3xl animate-pulse-glow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 right-10 h-72 w-72 rounded-full bg-violet-600/25 blur-3xl animate-pulse-glow"
        />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3 animate-fade-slide-up">
          <AtomMark className="h-8 w-8" />
          <span className="h-5 w-px bg-white/25" />
          <span className="text-base font-bold tracking-wider text-white">PRAZEON EPMS</span>
        </div>

        {/* Floating Glassmorphic Workspace Visual */}
        <div className="relative z-10 my-auto py-8">
          <div className="relative mx-auto max-w-lg">
            {/* Main Network Window */}
            <div className="rounded-2xl border border-cyan-400/25 bg-slate-900/65 p-4 backdrop-blur-md shadow-2xl shadow-cyan-950/50">
              <div className="flex items-center gap-1.5 border-b border-white/10 pb-2.5 mb-3">
                <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-blue-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-violet-400/70" />
                <span className="ml-3 text-xs font-medium text-slate-300">
                  Project &amp; Team Network
                </span>
              </div>

              <div className="flex gap-3">
                {/* Mini Left Nav */}
                <div className="flex flex-col gap-2 rounded-xl bg-white/5 p-2 text-slate-400">
                  <span className="rounded-lg bg-cyan-500/20 p-1.5 text-cyan-300">
                    <Home className="h-3.5 w-3.5" />
                  </span>
                  <span className="p-1.5">
                    <Users className="h-3.5 w-3.5" />
                  </span>
                  <span className="p-1.5">
                    <CheckSquare className="h-3.5 w-3.5" />
                  </span>
                  <span className="p-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                  </span>
                  <span className="p-1.5">
                    <Settings className="h-3.5 w-3.5" />
                  </span>
                </div>

                {/* Connected Team Hub */}
                <div className="relative flex-1 rounded-xl bg-slate-950/50 p-4 min-h-[195px] flex items-center justify-center border border-white/5">
                  {/* Connector SVG */}
                  <svg
                    viewBox="0 0 260 150"
                    className="absolute inset-0 h-full w-full pointer-events-none"
                    aria-hidden="true"
                  >
                    <line x1="60" y1="36" x2="130" y2="75" stroke="#22d3ee" strokeOpacity="0.45" strokeWidth="1.5" />
                    <line x1="200" y1="36" x2="130" y2="75" stroke="#22d3ee" strokeOpacity="0.45" strokeWidth="1.5" />
                    <line x1="60" y1="116" x2="130" y2="75" stroke="#a855f7" strokeOpacity="0.45" strokeWidth="1.5" />
                    <line x1="200" y1="116" x2="130" y2="75" stroke="#a855f7" strokeOpacity="0.45" strokeWidth="1.5" />
                  </svg>

                  {/* Center Glowing Node */}
                  <div className="relative z-10 flex h-9 w-9 items-center justify-center rounded-full bg-cyan-400/20 ring-2 ring-cyan-400/70 animate-pulse-glow">
                    <span className="h-3.5 w-3.5 rounded-full bg-cyan-300 shadow-lg shadow-cyan-400" />
                  </div>

                  {/* Member Avatars */}
                  <div className="absolute top-3 left-7 flex flex-col items-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-violet-400 bg-slate-800 text-xs font-bold text-violet-200 shadow-md">
                      PP
                    </div>
                    <span className="mt-1 text-[10px] text-slate-300">Priya P.</span>
                  </div>

                  <div className="absolute top-3 right-7 flex flex-col items-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-cyan-400 bg-slate-800 text-xs font-bold text-cyan-200 shadow-md">
                      RS
                    </div>
                    <span className="mt-1 text-[10px] text-slate-300">Rahul S.</span>
                  </div>

                  <div className="absolute bottom-2 left-7 flex flex-col items-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-sky-400 bg-slate-800 text-xs font-bold text-sky-200 shadow-md">
                      VN
                    </div>
                    <span className="mt-1 text-[10px] text-slate-300">Vikram N.</span>
                  </div>

                  <div className="absolute bottom-2 right-7 flex flex-col items-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-fuchsia-400 bg-slate-800 text-xs font-bold text-fuchsia-200 shadow-md">
                      AV
                    </div>
                    <span className="mt-1 text-[10px] text-slate-300">Ananya V.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Sprint Progress Card (Top Right) */}
            <div className="animate-float-slow absolute -top-6 -right-4 w-56 rounded-xl border border-cyan-300/30 bg-slate-900/85 p-3.5 backdrop-blur-md shadow-xl">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <Zap className="h-3.5 w-3.5 text-cyan-400" />
                <span>Sprint Progress</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-300">88% Completed</p>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 animate-progress-88" />
              </div>
            </div>

            {/* Floating Milestone Timeline Card (Mid Right) */}
            <div className="animate-float-delayed absolute top-28 -right-6 w-52 rounded-xl border border-violet-400/30 bg-slate-900/85 p-3 backdrop-blur-md shadow-xl">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white mb-2.5">
                <Flag className="h-3 w-3 text-cyan-400" />
                <span>Milestone Timeline</span>
              </div>
              <div className="flex items-center justify-between px-1 text-[10px] text-slate-300">
                <div className="flex flex-col items-center gap-1">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-cyan-400 text-slate-950 font-bold">
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                  <span>Plan</span>
                </div>
                <span className="h-0.5 flex-1 bg-gradient-to-r from-cyan-400 to-violet-500 -mt-3 mx-1" />
                <div className="flex flex-col items-center gap-1">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-cyan-400 text-slate-950 font-bold">
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                  <span>Build</span>
                </div>
                <span className="h-0.5 flex-1 bg-slate-700 -mt-3 mx-1" />
                <div className="flex flex-col items-center gap-1">
                  <span className="h-4 w-4 rounded-full border-2 border-violet-400 bg-slate-900" />
                  <span>Release</span>
                </div>
              </div>
            </div>

            {/* Floating Task Board Card (Bottom Left) */}
            <div className="animate-float-slow -mt-8 -ml-4 w-60 rounded-xl border border-cyan-400/30 bg-slate-900/90 p-3.5 backdrop-blur-md shadow-2xl">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white mb-2.5">
                <CheckSquare className="h-3.5 w-3.5 text-cyan-400" />
                <span>Task Board</span>
              </div>
              <div className="space-y-2 text-[11px]">
                <div className="flex items-center justify-between rounded-md bg-white/5 px-2 py-1.5">
                  <span className="text-slate-200">Design updates</span>
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                    Done
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-md bg-white/5 px-2 py-1.5">
                  <span className="text-slate-200">API integration</span>
                  <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                    In Progress
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-md bg-white/5 px-2 py-1.5">
                  <span className="text-slate-200">Project review</span>
                  <span className="rounded bg-slate-600/40 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                    To Do
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Tagline */}
        <div className="relative z-10 border-l-2 border-cyan-400 pl-4 animate-fade-slide-up">
          <h2 className="text-2xl xl:text-3xl font-bold leading-snug text-white">
            One team.
            <br />
            One clear direction.
          </h2>
          <p className="mt-2 text-xs xl:text-sm text-slate-300">
            Manage people, projects and progress in one connected workspace.
          </p>
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="relative flex items-center justify-center bg-[#F8FAFC] px-6 py-12 sm:px-10 overflow-hidden">
        {/* Faint Grid Background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'linear-gradient(to right, #e2e8f0 1px, transparent 1px), linear-gradient(to bottom, #e2e8f0 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        <div className="relative z-10 w-full max-w-md animate-fade-slide-up">
          {/* Top Brand Header */}
          <div className="mb-7 flex items-center justify-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 via-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25">
              <AtomMark className="h-7 w-7" />
            </div>
            <div>
              <p className="text-base font-bold tracking-wide text-slate-900">PRAZEON EPMS</p>
              <p className="text-xs text-slate-500">Employee &amp; Project Management System</p>
            </div>
          </div>

          <div className="text-center mb-6">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Welcome back</h1>
            <p className="mt-1 text-sm text-slate-500">Sign in to your workspace.</p>
          </div>

          {/* Role Context Switcher */}
          <div
            role="tablist"
            aria-label="Workspace role selector"
            className="mb-6 grid grid-cols-2 rounded-xl bg-slate-200/70 p-1 text-xs font-medium"
          >
            <button
              type="button"
              role="tab"
              aria-selected={roleView === 'employee'}
              onClick={() => handleRoleSwitch('employee')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition-all ${
                roleView === 'employee'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold ring-1 ring-sky-500/30'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="h-3.5 w-3.5 text-sky-600" />
              Employee
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roleView === 'admin'}
              onClick={() => handleRoleSwitch('admin')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition-all ${
                roleView === 'admin'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold ring-1 ring-violet-500/30'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-violet-600" />
              Administrator
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              <AlertCircle className="h-4.5 w-4.5 shrink-0 text-red-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {showForgotNote && (
            <div className="mb-4 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-800">
              Password resets are handled by your administrator. Please reach out to your system
              admin to reset your credentials.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Work email address
              </label>
              <div className="flex items-center rounded-xl border border-slate-300 bg-white transition-all focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/20">
                <span className="pl-3.5 text-slate-400">
                  <Mail className="h-4.5 w-4.5" />
                </span>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    roleView === 'admin' ? 'admin@prazeon.test' : 'employee@prazeon.test'
                  }
                  className="w-full rounded-r-xl bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                Password
              </label>
              <div className="flex items-center rounded-xl border border-slate-300 bg-white transition-all focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/20">
                <span className="pl-3.5 text-slate-400">
                  <Lock className="h-4.5 w-4.5" />
                </span>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="px-3.5 text-slate-400 hover:text-slate-700 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm pt-0.5">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-slate-700">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={rememberMe}
                  onClick={() => setRememberMe((prev) => !prev)}
                  className={`flex h-4.5 w-4.5 items-center justify-center rounded border transition-colors ${
                    rememberMe
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {rememberMe && <Check className="h-3 w-3 stroke-[3]" />}
                </button>
                <span>Remember me</span>
              </label>

              <button
                type="button"
                onClick={handleForgotClick}
                className="font-medium text-sky-600 hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="group w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-500/25 hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-60"
            >
              <span>{submitting ? 'Signing in...' : 'Sign in to workspace'}</span>
              {!submitting && (
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Need help?{' '}
            <button
              type="button"
              onClick={() => setShowForgotNote(true)}
              className="font-semibold text-sky-600 hover:underline"
            >
              Contact your administrator.
            </button>
          </p>
        </div>
      </div>

      {/* Administrator Password Reset Modal */}
      <Modal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        title="Reset Administrator Password"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAdminResetSubmit} className="space-y-3.5">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Verify your administrator email and registered 10-digit mobile number to set a new
            password.
          </p>

          {resetError && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {resetError}
            </p>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
              Administrator Email *
            </label>
            <input
              type="email"
              value={resetForm.email}
              onChange={(e) => setResetForm({ ...resetForm, email: e.target.value })}
              placeholder="admin@prazeon.test"
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
              Registered Mobile Number * (10 digits)
            </label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={resetForm.phone}
              onChange={(e) =>
                setResetForm({
                  ...resetForm,
                  phone: e.target.value.replace(/\D/g, '').slice(0, 10),
                })
              }
              placeholder="9876500001"
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
              New Password * (min 6 chars)
            </label>
            <input
              type="password"
              value={resetForm.newPassword}
              onChange={(e) => setResetForm({ ...resetForm, newPassword: e.target.value })}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
              Confirm New Password *
            </label>
            <input
              type="password"
              value={resetForm.confirmPassword}
              onChange={(e) =>
                setResetForm({ ...resetForm, confirmPassword: e.target.value })
              }
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsResetModalOpen(false)}
              className="rounded-md border border-gray-300 bg-white px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={resetting}
              className="rounded-md bg-blue-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {resetting ? 'Resetting...' : 'Reset Password'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
