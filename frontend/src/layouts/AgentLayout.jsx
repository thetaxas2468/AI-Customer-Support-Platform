import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import { disconnectSocket } from '../services/socket';

export default function AgentLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    disconnectSocket();
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-gray-50">
      <aside className="w-56 bg-white border-r border-gray-200 flex flex-col">
        <div className="h-14 flex items-center px-5 border-b border-gray-100">
          <span className="font-bold text-primary-600">SupportDesk</span>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          <NavLink
            to="/agent"
            end
            className={({ isActive }) =>
              `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
              }`
            }
          >
            All Tickets
          </NavLink>
        </nav>
        <div className="p-3 border-t border-gray-100">
          <p className="text-xs text-gray-500 px-3 mb-1">{user?.name}</p>
          <p className="text-xs text-gray-400 px-3 mb-2 capitalize">{user?.role}</p>
          <button
            onClick={handleLogout}
            className="w-full text-left px-3 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-lg"
          >
            Logout
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
