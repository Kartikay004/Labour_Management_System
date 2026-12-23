import React from 'react';
import { Menu, Calendar, Clock, PlusCircle } from 'lucide-react';

export const Navbar = ({ onOpenSidebar, onQuickAction }) => {
  const todayFormatted = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date());

  return (
    <header className="sticky top-0 z-30 flex h-14 sm:h-16 w-full items-center justify-between gap-2 border-b border-slate-200/80 bg-white/90 px-3 sm:px-6 backdrop-blur-md">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 ring-4 ring-emerald-100" />
          <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
            Worksite Operational
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* Date display */}
        <div className="hidden sm:flex items-center gap-1.5 rounded-xl bg-slate-100/80 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap">
          <Calendar className="h-3.5 w-3.5 text-indigo-600" />
          <span>{todayFormatted}</span>
        </div>

        {/* Currency badge */}
        <div className="flex items-center gap-1 rounded-xl bg-indigo-50 px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold text-indigo-700 border border-indigo-100 whitespace-nowrap">
          <span>₹ INR Ledger</span>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
