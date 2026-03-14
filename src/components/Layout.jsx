import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from "framer-motion";
import AnimatedLogo from "../components/AnimatedLogo";

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Logout error', err);
    }
  };

  return (
    <div className="flex h-screen bg-slate-950">

      {/* Sidebar */}
      <aside className="flex w-64 flex-col border-r border-slate-800 bg-slate-900 p-4">

        {/* Logo */}
        <div className="flex items-center gap-2">
          {/* <motion.div
  initial={{ scale: 0.8, rotate: -10 }}
  animate={{ scale: 1, rotate: 0 }}
  whileHover={{ scale: 1.15, rotate: 8 }}
  transition={{ type: "spring", stiffness: 260, damping: 20 }}
  className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-400 via-indigo-500 to-purple-600 text-xl font-black text-white shadow-lg"
>
  <motion.span
    animate={{ y: [0, -2, 0] }}
    transition={{
      repeat: Infinity,
      duration: 2,
      ease: "easeInOut"
    }}
  >
    H
  </motion.span>
</motion.div> */}
<AnimatedLogo />

          <div className="flex flex-col">
            <span className="text-sm font-semibold text-slate-100">
              HabitFlow
            </span>
            <span className="text-xs text-slate-400">
              Daily habit dashboard
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="mt-8 flex flex-col gap-2">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
            }
          >
            <span className="text-lg">📊</span>
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
            }
          >
            <span className="text-lg">👤</span>
            <span>Profile</span>
          </NavLink>
        </nav>

        {/* Bottom User Section */}
        <div className="mt-auto flex items-center gap-3 border-t border-slate-800 pt-4">

          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-medium text-slate-100">
              {user?.displayName || 'Habit Master'}
            </p>
            <p className="truncate text-xs text-slate-400">
              {user?.email}
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="btn-secondary whitespace-nowrap px-3 py-1 text-xs"
          >
            Logout
          </button>

        </div>

      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6">
        {children}
      </main>

    </div>
  );
};

export default Layout;