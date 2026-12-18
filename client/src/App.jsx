import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import AdminDashboard from './pages/admin/Dashboard.jsx';
import Employees from './pages/admin/Employees.jsx';
import EmployeeProfile from './pages/admin/EmployeeProfile.jsx';
import Projects from './pages/admin/Projects.jsx';
import ProjectDetails from './pages/admin/ProjectDetails.jsx';
import AdminTasks from './pages/admin/Tasks.jsx';
import ActivityLogs from './pages/admin/ActivityLogs.jsx';
import AdminProfile from './pages/admin/Profile.jsx';
import EmployeeDashboard from './pages/employee/Dashboard.jsx';
import MyProjects from './pages/employee/MyProjects.jsx';
import EmployeeProjectDetails from './pages/employee/ProjectDetails.jsx';
import MyTasks from './pages/employee/MyTasks.jsx';
import Profile from './pages/employee/Profile.jsx';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/employee/dashboard'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<HomeRedirect />} />

            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route element={<Layout />}>
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/employees" element={<Employees />} />
                <Route path="/admin/employees/:id" element={<EmployeeProfile />} />
                <Route path="/admin/projects" element={<Projects />} />
                <Route path="/admin/projects/:id" element={<ProjectDetails />} />
                <Route path="/admin/tasks" element={<AdminTasks />} />
                <Route path="/admin/activity" element={<ActivityLogs />} />
                <Route path="/admin/profile" element={<AdminProfile />} />
              </Route>
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['employee']} />}>
              <Route element={<Layout />}>
                <Route path="/employee/dashboard" element={<EmployeeDashboard />} />
                <Route path="/employee/projects" element={<MyProjects />} />
                <Route path="/employee/projects/:id" element={<EmployeeProjectDetails />} />
                <Route path="/employee/tasks" element={<MyTasks />} />
                <Route path="/employee/profile" element={<Profile />} />
              </Route>
            </Route>

            <Route path="*" element={<HomeRedirect />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
