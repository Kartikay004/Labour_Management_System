import React from 'react';

export const StatusBadge = ({ status, size = 'sm' }) => {
  let config = {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    dot: 'bg-slate-400',
    label: status
  };

  switch (status) {
    case 'Present':
      config = {
        bg: 'bg-emerald-50 border border-emerald-200/80',
        text: 'text-emerald-700',
        dot: 'bg-emerald-500',
        label: 'Present (1.0)'
      };
      break;
    case 'Half Day':
      config = {
        bg: 'bg-amber-50 border border-amber-200/80',
        text: 'text-amber-700',
        dot: 'bg-amber-500',
        label: 'Half Day (0.5)'
      };
      break;
    case 'Absent':
      config = {
        bg: 'bg-rose-50 border border-rose-200/80',
        text: 'text-rose-700',
        dot: 'bg-rose-500',
        label: 'Absent (0.0)'
      };
      break;
    case 'Unmarked':
      config = {
        bg: 'bg-slate-100 border border-slate-200',
        text: 'text-slate-600',
        dot: 'bg-slate-400',
        label: 'Unmarked'
      };
      break;
    case 'Active':
      config = {
        bg: 'bg-emerald-50 border border-emerald-200',
        text: 'text-emerald-700',
        dot: 'bg-emerald-500',
        label: 'Active'
      };
      break;
    case 'Archived':
      config = {
        bg: 'bg-slate-100 border border-slate-200',
        text: 'text-slate-600',
        dot: 'bg-slate-400',
        label: 'Archived'
      };
      break;
    case 'Advance':
      config = {
        bg: 'bg-amber-50 border border-amber-200',
        text: 'text-amber-700',
        dot: 'bg-amber-500',
        label: 'Advance'
      };
      break;
    case 'Wage Payment':
      config = {
        bg: 'bg-indigo-50 border border-indigo-200',
        text: 'text-indigo-700',
        dot: 'bg-indigo-500',
        label: 'Wage Payment'
      };
      break;
    case 'Refund/Credit':
      config = {
        bg: 'bg-teal-50 border border-teal-200',
        text: 'text-teal-700',
        dot: 'bg-teal-500',
        label: 'Credit / Refund'
      };
      break;
    default:
      config = {
        bg: 'bg-slate-100 border border-slate-200',
        text: 'text-slate-700',
        dot: 'bg-slate-400',
        label: status || 'Unknown'
      };
  }

  const sizeClasses = size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium tracking-wide ${config.bg} ${config.text} ${sizeClasses}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      <span>{config.label}</span>
    </span>
  );
};

export default StatusBadge;
