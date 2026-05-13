// ─── App router ───────────────────────────────────────────────────────────────
// Defines all routes and access control for the three user roles.
//
// Route structure:
//   /             → RoleRedirect  (sends user to the right dashboard)
//   /login        → LoginPage
//   /register     → RegisterPage
//   /customer/*   → CustomerLayout  (role: customer only)
//   /agent/*      → AgentLayout     (role: agent or admin)
//   /admin/*      → AdminLayout     (role: admin only)
// ─────────────────────────────────────────────────────────────────────────────
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/authStore';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CustomerLayout from './layouts/CustomerLayout';
import AgentLayout from './layouts/AgentLayout';
import AdminLayout from './layouts/AdminLayout';
import CustomerHome from './pages/customer/CustomerHome';
import CustomerChat from './pages/customer/CustomerChat';
import AgentHome from './pages/agent/AgentHome';
import AgentChat from './pages/agent/AgentChat';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';

/**
 * ProtectedRoute — Wrapper that blocks unauthenticated users and users
 * whose role is not in the allowed list.
 *
 * @param {React.ReactNode} children - The page/layout to render
 * @param {string[]} roles - Allowed roles (e.g. ['agent', 'admin'])
 */
const ProtectedRoute = ({ children, roles }) => {
  const { user, token } = useAuthStore();

  // Not logged in → go to login
  if (!token || !user) return <Navigate to="/login" replace />;

  // Wrong role → redirect to root which will re-route to their own dashboard
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;

  return children;
};

/**
 * RoleRedirect — Sends the user to the correct dashboard based on their role.
 * Used at the "/" path so the app never lands on a blank screen.
 */
const RoleRedirect = () => {
  const { user } = useAuthStore();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'agent') return <Navigate to="/agent" replace />;
  return <Navigate to="/customer" replace />;
};

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Root always redirects — never renders anything directly */}
        <Route path="/" element={<RoleRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Customer section — nested routes share CustomerLayout (top nav) */}
        <Route
          path="/customer"
          element={
            <ProtectedRoute roles={['customer']}>
              <CustomerLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<CustomerHome />} />
          <Route path="ticket/:id" element={<CustomerChat />} />
        </Route>

        {/* Agent section — admins can also access this to chat with customers */}
        <Route
          path="/agent"
          element={
            <ProtectedRoute roles={['agent', 'admin']}>
              <AgentLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AgentHome />} />
          <Route path="ticket/:id" element={<AgentChat />} />
        </Route>

        {/* Admin section — dashboard + user management */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
        </Route>

        {/* Any unknown URL → redirect to root (which re-routes by role) */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
