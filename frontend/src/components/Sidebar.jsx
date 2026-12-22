import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CalendarCheck2,
  Receipt,
  FileSpreadsheet,
  LogOut,
  HardHat,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Labourers', href: '/labourers', icon: Users },
  { name: 'Daily Attendance', href: '/attendance', icon: CalendarCheck2 },
  { name: 'Transactions & Advances', href: '/transactions', icon: Receipt },
  { name: 'Payroll & Reports', href: '/reports', icon: FileSpreadsheet }
];

export const Sidebar = ({ onClose }) => {
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full w-64 flex-col justify-between bg-slate-900 text-white shadow-xl">
      {/* Brand Header */}
      <div>
        <div className="flex items-center gap-3 px-6 py-6 border-b border-slate-800/80">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-400 text-white shadow-lg shadow-indigo-500/25">
            <HardHat className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-white flex items-center gap-1.5">
              Swadesh's<span className="text-indigo-400">Pro</span>
            </h1>
            <p className="text-[11px] font-medium text-slate-400">Labour & Wage ERP</p>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="mt-6 space-y-1 px-3">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              end={item.href === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150 ${isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <item.icon
                      className={`h-5 w-5 transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-indigo-400'
                        }`}
                    />
                    <span>{item.name}</span>
                  </div>
                  {isActive && <ChevronRight className="h-4 w-4 text-indigo-200" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* User Footer & Logout */}
      <div className="border-t border-slate-800/80 p-4">
        <div className="flex items-center justify-between rounded-xl bg-slate-800/50 p-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300 font-bold text-sm">
              {user?.name ? user.name[0].toUpperCase() : 'M'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{user?.name || 'Site Manager'}</p>
              <p className="text-[11px] text-slate-400 truncate">{user?.email || ''}</p>
            </div>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-700/60 hover:text-rose-400 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
