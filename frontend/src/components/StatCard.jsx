import React from 'react';

const colorMap = {
  indigo: {
    bg: 'bg-indigo-50/70',
    border: 'border-indigo-100',
    iconBg: 'bg-indigo-600 text-white',
    text: 'text-indigo-600',
    glow: 'group-hover:border-indigo-300'
  },
  emerald: {
    bg: 'bg-emerald-50/70',
    border: 'border-emerald-100',
    iconBg: 'bg-emerald-600 text-white',
    text: 'text-emerald-600',
    glow: 'group-hover:border-emerald-300'
  },
  amber: {
    bg: 'bg-amber-50/70',
    border: 'border-amber-100',
    iconBg: 'bg-amber-500 text-white',
    text: 'text-amber-600',
    glow: 'group-hover:border-amber-300'
  },
  rose: {
    bg: 'bg-rose-50/70',
    border: 'border-rose-100',
    iconBg: 'bg-rose-600 text-white',
    text: 'text-rose-600',
    glow: 'group-hover:border-rose-300'
  },
  sky: {
    bg: 'bg-sky-50/70',
    border: 'border-sky-100',
    iconBg: 'bg-sky-600 text-white',
    text: 'text-sky-600',
    glow: 'group-hover:border-sky-300'
  },
  slate: {
    bg: 'bg-slate-50',
    border: 'border-slate-200',
    iconBg: 'bg-slate-700 text-white',
    text: 'text-slate-700',
    glow: 'group-hover:border-slate-300'
  }
};

const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color = 'indigo',
  badge,
  onClick
}) => {
  const scheme = colorMap[color] || colorMap.indigo;

  return (
    <div
      onClick={onClick}
      className={`group relative overflow-hidden rounded-2xl border ${scheme.border} bg-white p-4 sm:p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${scheme.glow} ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-semibold tracking-wide text-slate-500 uppercase">{title}</p>
          <h3 className="mt-1.5 sm:mt-2 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 break-words">{value}</h3>
          {subtitle && (
            <p className="mt-1 text-[11px] sm:text-xs text-slate-500 flex items-center gap-1.5">{subtitle}</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          {Icon && (
            <div className={`flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-xl shadow-sm ${scheme.iconBg}`}>
              <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          )}
          {badge && (
            <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[10px] sm:text-xs font-medium bg-slate-100 text-slate-700 whitespace-nowrap">
              {badge}
            </span>
          )}
        </div>
      </div>
      <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-${color}-500/20 to-transparent`} />
    </div>
  );
};

export default StatCard;
