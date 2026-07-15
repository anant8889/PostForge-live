import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  const navLink = (to, label) => (
    <Link
      to={to}
      className={`rounded-md px-3 py-1.5 text-sm font-medium ${
        pathname.startsWith(to) ? 'bg-forge-50 text-forge-700' : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      {label}
    </Link>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link to="/dashboard" className="text-lg font-bold text-forge-700">
            PostForge
          </Link>
          <nav className="flex items-center gap-1">
            {navLink('/dashboard', 'Dashboard')}
            {navLink('/calendar', 'Calendar')}
            {navLink('/composer', 'Composer')}
          </nav>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">{user?.name}</span>
            <button onClick={logout} className="btn-secondary text-xs">
              Log out
            </button>
          </div>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
