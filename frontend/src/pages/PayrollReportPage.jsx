import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Calendar,
  Filter,
  Users,
  Eye,
  ArrowRight,
  TrendingUp,
  DollarSign
} from 'lucide-react';
import api, { formatINR, downloadCSV } from '../api/axios';
import StatusBadge from '../components/StatusBadge';

export const PayrollReportPage = () => {
  const navigate = useNavigate();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('Active');

  // Date range presets
  const [preset, setPreset] = useState('thisMonth');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Set default to this month
  useEffect(() => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const today = now.toISOString().split('T')[0];
    setStartDate(firstDay);
    setEndDate(today);
  }, []);

  const fetchReport = async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams();
      if (startDate) query.append('startDate', startDate);
      if (endDate) query.append('endDate', endDate);
      if (statusFilter) query.append('status', statusFilter);

      const res = await api.get(`/ledger/payroll-summary?${query.toString()}`);
      if (res.data?.success) {
        setReport(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load payroll report', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (startDate && endDate) {
      fetchReport();
    }
  }, [startDate, endDate, statusFilter]);

  const handleApplyPreset = (p) => {
    setPreset(p);
    const now = new Date();
    const today = now.toISOString().split('T')[0];

    if (p === 'today') {
      setStartDate(today);
      setEndDate(today);
    } else if (p === 'thisWeek') {
      const day = now.getDay();
      const diff = day === 0 ? 6 : day - 1;
      const monday = new Date(now);
      monday.setDate(now.getDate() - diff);
      setStartDate(monday.toISOString().split('T')[0]);
      setEndDate(today);
    } else if (p === 'thisMonth') {
      const first = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      setStartDate(first);
      setEndDate(today);
    } else if (p === 'all') {
      setStartDate('');
      setEndDate('');
      fetchReport();
    }
  };

  const handleExportCSV = async () => {
    try {
      const path = `/export/payroll?startDate=${startDate}&endDate=${endDate}&status=${statusFilter}`;
      await downloadCSV(path, `Payroll_Report_${startDate || 'all'}_to_${endDate || 'all'}.csv`);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to export payroll CSV');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between no-print">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Consolidated Payroll & Wage Sheet
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Master labour payroll breakdown with days worked, wages earned, advances, and net closing balances.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>Export Payroll CSV</span>
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
          >
            <Printer className="h-4 w-4" />
            <span>Print Sheet</span>
          </button>
        </div>
      </div>

      {/* Date Filters Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between no-print">
        {/* Presets */}
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
          {[
            { id: 'today', label: 'Today' },
            { id: 'thisWeek', label: 'This Week' },
            { id: 'thisMonth', label: 'This Month' },
            { id: 'all', label: 'All Time' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => handleApplyPreset(item.id)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                preset === item.id
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Custom date range inputs */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <span className="text-xs text-slate-400 font-medium hidden sm:inline">Custom Range:</span>
          <input
            type="date"
            aria-label="Start Date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPreset('custom');
            }}
            className="flex-1 min-w-[130px] sm:flex-initial rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            aria-label="End Date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPreset('custom');
            }}
            className="flex-1 min-w-[130px] sm:flex-initial rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="Active">Active Workers</option>
            <option value="Archived">Archived Workers</option>
            <option value="All">All Workers</option>
          </select>
        </div>
      </div>

      {/* Grand Totals Bar */}
      {report?.totals && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Personnel</p>
            <p className="mt-1 text-base sm:text-lg font-black text-slate-900">{report.labourerCount} Workers</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Payable Days</p>
            <p className="mt-1 text-base sm:text-lg font-black text-slate-900">{report.totals.payableDays} Days</p>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 shadow-sm min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Gross Wages</p>
            <p className="mt-1 text-base sm:text-lg font-black text-indigo-900 break-words">{formatINR(report.totals.earnedWages)}</p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 shadow-sm min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Advances Deducted</p>
            <p className="mt-1 text-base sm:text-lg font-black text-amber-900 break-words">{formatINR(report.totals.advances)}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Wage Payments</p>
            <p className="mt-1 text-base sm:text-lg font-black text-slate-900 break-words">{formatINR(report.totals.wagePayments)}</p>
          </div>

          <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 shadow-sm min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Total Net Payable</p>
            <p className="mt-1 text-base sm:text-lg font-black text-emerald-950 break-words">{formatINR(report.totals.netPayable)}</p>
          </div>
        </div>
      )}

      {/* Payroll Master (Mobile Cards + Desktop/Print Table) */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Mobile Card View */}
        <div className="divide-y divide-slate-100 md:hidden print:hidden">
          {loading ? (
            <div className="py-10 text-center text-xs text-slate-400">
              <div className="flex flex-col items-center gap-2">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                <span>Aggregating master payroll records...</span>
              </div>
            </div>
          ) : !report?.rows || report.rows.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-slate-400">
              No workforce records available for this period.
            </div>
          ) : (
            report.rows.map((row) => (
              <div key={row.labourerId} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{row.name}</p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {row.code} · ₹{row.defaultDailyWage}/day
                    </p>
                  </div>
                  <button
                    onClick={() => navigate(`/ledger/${row.labourerId}`)}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 shrink-0"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Passbook</span>
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-slate-50 p-2 text-center text-[11px]">
                  <div>
                    <p className="text-[10px] text-slate-400">Full</p>
                    <p className="font-bold text-emerald-700">{row.attendance.fullDays}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Half</p>
                    <p className="font-bold text-amber-700">{row.attendance.halfDays}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Absent</p>
                    <p className="font-bold text-rose-600">{row.attendance.absentDays}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Payable</p>
                    <p className="font-black text-slate-900">{row.attendance.payableDays}d</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Gross:</span>
                    <span className="font-bold text-slate-900">{formatINR(row.attendance.earnedWages)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Advances:</span>
                    <span className="font-semibold text-amber-600">
                      {row.transactions.advances > 0 ? formatINR(row.transactions.advances) : '-'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Paid Out:</span>
                    <span className="font-semibold text-slate-700">
                      {row.transactions.wagePayments > 0 ? formatINR(row.transactions.wagePayments) : '-'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Net:</span>
                    <span
                      className={`font-mono font-bold ${
                        row.closingBalance > 0
                          ? 'text-emerald-700'
                          : row.closingBalance < 0
                          ? 'text-amber-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {formatINR(row.closingBalance)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop & Print Table View */}
        <div className="hidden md:block print:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3.5 pl-6 pr-3">Labourer</th>
                <th className="px-2.5 py-3.5 text-center">Rate (₹)</th>
                <th className="px-2.5 py-3.5 text-center">Full (1.0)</th>
                <th className="px-2.5 py-3.5 text-center">Half (0.5)</th>
                <th className="px-2.5 py-3.5 text-center">Absent</th>
                <th className="px-2.5 py-3.5 text-center">Payable Days</th>
                <th className="px-2.5 py-3.5 text-right">Gross Wages</th>
                <th className="px-2.5 py-3.5 text-right">Advances</th>
                <th className="px-2.5 py-3.5 text-right">Paid Out</th>
                <th className="px-2.5 py-3.5 text-right">Net Payable</th>
                <th className="py-3.5 pl-2.5 pr-6 text-right no-print">Passbook</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="11" className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                      <span>Aggregating master payroll records...</span>
                    </div>
                  </td>
                </tr>
              ) : !report?.rows || report.rows.length === 0 ? (
                <tr>
                  <td colSpan="11" className="py-12 text-center text-slate-400">
                    No workforce records available for this period.
                  </td>
                </tr>
              ) : (
                report.rows.map((row) => (
                  <tr key={row.labourerId} className="hover:bg-slate-50/80 transition-colors">
                    {/* Worker */}
                    <td className="py-3 pl-6 pr-3 font-semibold text-slate-900">
                      <div>
                        <span className="font-bold">{row.name}</span>
                        <span className="ml-1.5 font-mono text-[10px] text-slate-500">
                          {row.code}
                        </span>
                      </div>
                    </td>

                    {/* Wage rate */}
                    <td className="px-2.5 py-3 text-center text-slate-700 font-medium">
                      ₹{row.defaultDailyWage}
                    </td>

                    {/* Days breakdown */}
                    <td className="px-2.5 py-3 text-center text-emerald-700 font-semibold">
                      {row.attendance.fullDays}
                    </td>
                    <td className="px-2.5 py-3 text-center text-amber-700 font-semibold">
                      {row.attendance.halfDays}
                    </td>
                    <td className="px-2.5 py-3 text-center text-rose-600 font-semibold">
                      {row.attendance.absentDays}
                    </td>
                    <td className="px-2.5 py-3 text-center font-bold text-slate-900 bg-slate-50/50">
                      {row.attendance.payableDays}
                    </td>

                    {/* Financials */}
                    <td className="px-2.5 py-3 text-right font-bold text-slate-900">
                      {formatINR(row.attendance.earnedWages)}
                    </td>

                    <td className="px-2.5 py-3 text-right font-semibold text-amber-600">
                      {row.transactions.advances > 0 ? formatINR(row.transactions.advances) : '-'}
                    </td>

                    <td className="px-2.5 py-3 text-right font-semibold text-slate-700">
                      {row.transactions.wagePayments > 0 ? formatINR(row.transactions.wagePayments) : '-'}
                    </td>

                    {/* Net balance */}
                    <td className="px-2.5 py-3 text-right font-bold font-mono">
                      <span
                        className={
                          row.closingBalance > 0
                            ? 'text-emerald-700'
                            : row.closingBalance < 0
                            ? 'text-amber-700'
                            : 'text-slate-500'
                        }
                      >
                        {formatINR(row.closingBalance)}
                      </span>
                    </td>

                    {/* Passbook Link */}
                    <td className="py-3 pl-2.5 pr-6 text-right no-print">
                      <button
                        onClick={() => navigate(`/ledger/${row.labourerId}`)}
                        className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50"
                        title="View Detailed Worker Passbook"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {/* Grand Totals Footer */}
            {report?.totals && (
              <tfoot className="border-t-2 border-slate-300 bg-slate-50 font-bold text-slate-900 text-xs">
                <tr>
                  <td className="py-4 pl-6 pr-3">GRAND TOTALS</td>
                  <td className="px-2.5 py-4 text-center">-</td>
                  <td className="px-2.5 py-4 text-center text-emerald-700">{report.totals.fullDays}</td>
                  <td className="px-2.5 py-4 text-center text-amber-700">{report.totals.halfDays}</td>
                  <td className="px-2.5 py-4 text-center text-rose-700">{report.totals.absentDays}</td>
                  <td className="px-2.5 py-4 text-center font-black">{report.totals.payableDays}</td>
                  <td className="px-2.5 py-4 text-right font-black text-indigo-900">
                    {formatINR(report.totals.earnedWages)}
                  </td>
                  <td className="px-2.5 py-4 text-right font-black text-amber-700">
                    {formatINR(report.totals.advances)}
                  </td>
                  <td className="px-2.5 py-4 text-right font-black text-slate-900">
                    {formatINR(report.totals.wagePayments)}
                  </td>
                  <td className="px-2.5 py-4 text-right font-black font-mono text-emerald-700 text-sm">
                    {formatINR(report.totals.closingBalance)}
                  </td>
                  <td className="py-4 pl-2.5 pr-6 no-print"></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};

export default PayrollReportPage;
