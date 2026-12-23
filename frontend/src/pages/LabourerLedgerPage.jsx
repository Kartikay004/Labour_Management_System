import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Download,
  Wallet,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  FileText,
  BadgeAlert,
  Sparkles
} from 'lucide-react';
import api, { formatINR, downloadCSV } from '../api/axios';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';

export const LabourerLedgerPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [ledgerData, setLedgerData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Date range filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Settlement Modal
  const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);
  const [settleForm, setSettleForm] = useState({
    amount: '',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'Cash',
    referenceNumber: '',
    remarks: 'Full wage balance settlement payout'
  });
  const [settling, setSettling] = useState(false);
  const [settleSuccessMsg, setSettleSuccessMsg] = useState('');

  const fetchLedger = async () => {
    try {
      setLoading(true);
      setError('');
      const query = new URLSearchParams();
      if (startDate) query.append('startDate', startDate);
      if (endDate) query.append('endDate', endDate);

      const res = await api.get(`/ledger/labourer/${id}?${query.toString()}`);
      if (res.data?.success) {
        setLedgerData(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load worker passbook');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, [id, startDate, endDate]);

  const handleOpenSettle = () => {
    if (!ledgerData) return;
    const net = ledgerData.summary?.netPayable || 0;
    setSettleForm({
      amount: net,
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'Cash',
      referenceNumber: '',
      remarks: `Wage balance settlement payout for ${ledgerData.labourer?.name}`
    });
    setSettleSuccessMsg('');
    setIsSettleModalOpen(true);
  };

  const handleSettleSubmit = async (e) => {
    e.preventDefault();
    setSettling(true);
    try {
      const res = await api.post(`/ledger/settle/${id}`, settleForm);
      if (res.data?.success) {
        setIsSettleModalOpen(false);
        setSettleSuccessMsg(res.data.message);
        fetchLedger();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Settlement failed');
    } finally {
      setSettling(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      const path = `/export/ledger/${id}?startDate=${startDate}&endDate=${endDate}`;
      await downloadCSV(path, `Ledger_${id}.csv`);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to export passbook CSV');
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
          <p className="text-xs font-semibold text-slate-500">Loading worker passbook & ledger...</p>
        </div>
      </div>
    );
  }

  if (error || !ledgerData) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-800">
        <h3 className="text-sm font-bold">Failed to load ledger</h3>
        <p className="mt-1 text-xs">{error}</p>
        <button
          onClick={() => navigate('/labourers')}
          className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-700"
        >
          Return to Labourers
        </button>
      </div>
    );
  }

  const { labourer, openingBalance, closingBalance, summary, entries } = ledgerData;

  return (
    <div className="space-y-6">
      {/* Top Navigation & Action Buttons */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between no-print">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/labourers')}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 break-words">
                {labourer.name}
              </h1>
              <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-bold text-indigo-700 border border-indigo-200">
                {labourer.labourerId}
              </span>
              <StatusBadge status={labourer.status} size="xs" />
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Official Wage Passbook & Chronological Financial Ledger
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            <span>Print Passbook</span>
          </button>

          {closingBalance > 0 && (
            <button
              onClick={handleOpenSettle}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-500 transition-colors"
            >
              <Wallet className="h-4 w-4" />
              <span>Settle Net Balance ({formatINR(closingBalance)})</span>
            </button>
          )}
        </div>
      </div>

      {/* Success Notification */}
      {settleSuccessMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2 no-print">
          <Sparkles className="h-4 w-4 text-emerald-600" />
          <span>{settleSuccessMsg}</span>
        </div>
      )}

      {/* Worker Profile Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Standard Daily Wage</p>
            <p className="mt-1 text-lg font-black text-slate-900">₹{labourer.defaultDailyWage}/day</p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Joining Date</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">{labourer.joiningDate}</p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Camp / Address</p>
            <p className="mt-1 text-sm font-semibold text-slate-800 truncate">{labourer.address || 'Site Camp'}</p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Remarks / Skill</p>
            <p className="mt-1 text-sm font-semibold text-slate-800 truncate">{labourer.remarks || '-'}</p>
          </div>
        </div>
      </div>

      {/* Financial Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-sm min-w-0">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">Days Worked</p>
          <p className="mt-1 text-lg sm:text-xl font-black text-slate-900">
            {summary.attendance.payableDays} Days
          </p>
          <p className="mt-1 text-[10px] sm:text-[11px] text-slate-400">
            {summary.attendance.fullDays} Full · {summary.attendance.halfDays} Half
          </p>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5 sm:p-4 shadow-sm min-w-0">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-indigo-700">Gross Wages Earned</p>
          <p className="mt-1 text-lg sm:text-xl font-black text-indigo-900 break-words">
            {formatINR(summary.attendance.earnedWages)}
          </p>
          <p className="mt-1 text-[10px] sm:text-[11px] text-indigo-600">Total payable credits</p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 sm:p-4 shadow-sm min-w-0">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-700">Advances Deducted</p>
          <p className="mt-1 text-lg sm:text-xl font-black text-amber-900 break-words">
            {formatINR(summary.transactions.advances)}
          </p>
          <p className="mt-1 text-[10px] sm:text-[11px] text-amber-600">Cash / UPI advances</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-sm min-w-0">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">Wages Paid</p>
          <p className="mt-1 text-lg sm:text-xl font-black text-slate-900 break-words">
            {formatINR(summary.transactions.wagePayments)}
          </p>
          <p className="mt-1 text-[10px] sm:text-[11px] text-slate-400">Disbursed installments</p>
        </div>

        <div
          className={`rounded-2xl border p-3.5 sm:p-4 shadow-sm col-span-2 lg:col-span-1 min-w-0 ${closingBalance > 0
            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
            : closingBalance < 0
              ? 'border-amber-300 bg-amber-50 text-amber-900'
              : 'border-slate-200 bg-slate-50 text-slate-900'
            }`}
        >
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">
            {closingBalance > 0 ? 'Net Payable Balance' : closingBalance < 0 ? 'Excess Advance' : 'Settled Balance'}
          </p>
          <p className="mt-1 text-xl sm:text-2xl font-black break-words">
            {formatINR(Math.abs(closingBalance))}
          </p>
          <p className="mt-1 text-[10px] sm:text-[11px]">
            {closingBalance > 0 ? 'Owed to worker' : closingBalance < 0 ? 'Worker owes company' : 'Zero balance'}
          </p>
        </div>
      </div>

      {/* Passbook Chronological Ledger Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 bg-slate-50/80 px-4 sm:px-6 py-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Chronological Passbook Entries</h2>
            <p className="text-xs text-slate-500">
              Opening Balance: {formatINR(openingBalance)} · Closing Balance: {formatINR(closingBalance)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <span className="text-xs text-slate-400 font-medium hidden sm:inline">Filter Period:</span>
            <input
              type="date"
              aria-label="Start Date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="flex-1 min-w-[130px] sm:flex-initial rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              aria-label="End Date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="flex-1 min-w-[130px] sm:flex-initial rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
            />
            {(startDate || endDate) && (
              <button
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="text-xs text-indigo-600 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="divide-y divide-slate-100 md:hidden print:hidden">
          {startDate && (
            <div className="flex items-center justify-between bg-slate-50/70 px-4 py-3 text-xs font-semibold text-slate-600">
              <span>Opening ({startDate})</span>
              <span className="font-mono font-bold text-slate-900">{formatINR(openingBalance)}</span>
            </div>
          )}

          {entries.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-slate-400">
              No attendance or financial transactions recorded in this period.
            </div>
          ) : (
            entries.map((entry) => (
              <div key={entry.id} className="p-4 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900">{entry.date}</span>
                      <span
                        className={`inline-flex rounded px-1.5 py-0.5 text-[10px] font-bold ${entry.category === 'Attendance'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : entry.type === 'Advance'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          }`}
                      >
                        {entry.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-700">
                      {entry.type}
                      {entry.payableDays !== undefined && (
                        <span className="ml-1.5 text-slate-500 font-mono text-[10px]">
                          ({entry.payableDays}d @ ₹{entry.rate})
                        </span>
                      )}
                      {entry.paymentMethod && (
                        <span className="ml-1.5 text-slate-500 text-[10px]">
                          via {entry.paymentMethod}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    {entry.credit > 0 && (
                      <p className="text-xs font-bold text-emerald-600">+{formatINR(entry.credit)}</p>
                    )}
                    {entry.debit > 0 && (
                      <p className="text-xs font-bold text-rose-600">-{formatINR(entry.debit)}</p>
                    )}
                    <p className="text-[11px] font-mono font-bold text-slate-600 mt-0.5">
                      Bal: {formatINR(entry.runningBalance)}
                    </p>
                  </div>
                </div>

                {entry.remarks && (
                  <p className="text-[11px] text-slate-400 italic">{entry.remarks}</p>
                )}
              </div>
            ))
          )}

          <div className="flex items-center justify-between bg-slate-50 border-t-2 border-slate-200 px-4 py-3 text-xs font-bold text-slate-900">
            <span>Closing Net Balance</span>
            <span
              className={`font-mono text-sm font-black ${closingBalance > 0
                ? 'text-emerald-700'
                : closingBalance < 0
                  ? 'text-amber-700'
                  : 'text-slate-700'
                }`}
            >
              {formatINR(closingBalance)}
            </span>
          </div>
        </div>

        {/* Desktop & Print Table View */}
        <div className="hidden md:block print:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3.5 pl-6 pr-3">Date</th>
                <th className="px-3 py-3.5">Category</th>
                <th className="px-3 py-3.5">Transaction / Attendance Details</th>
                <th className="px-3 py-3.5 text-right">Credit (Wages +)</th>
                <th className="px-3 py-3.5 text-right">Debit (Paid -)</th>
                <th className="py-3.5 pl-3 pr-6 text-right">Running Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {/* Opening balance row if period is specified */}
              {startDate && (
                <tr className="bg-slate-50/60 font-semibold text-slate-600">
                  <td className="py-3 pl-6 pr-3">{startDate}</td>
                  <td className="px-3 py-3">Opening</td>
                  <td className="px-3 py-3">Opening Balance brought forward</td>
                  <td className="px-3 py-3 text-right">-</td>
                  <td className="px-3 py-3 text-right">-</td>
                  <td className="py-3 pl-3 pr-6 text-right font-mono font-bold text-slate-900">
                    {formatINR(openingBalance)}
                  </td>
                </tr>
              )}

              {entries.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400">
                    No attendance or financial transactions recorded in this period.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 pl-6 pr-3 font-semibold text-slate-900">
                      {entry.date}
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-[10px] font-bold ${entry.category === 'Attendance'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : entry.type === 'Advance'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          }`}
                      >
                        {entry.category}
                      </span>
                    </td>

                    <td className="px-3 py-3">
                      <span className="font-semibold text-slate-800">{entry.type}</span>
                      {entry.payableDays !== undefined && (
                        <span className="ml-2 text-slate-500 font-mono text-[11px]">
                          ({entry.payableDays} day @ ₹{entry.rate})
                        </span>
                      )}
                      {entry.paymentMethod && (
                        <span className="ml-2 text-slate-500 text-[11px]">
                          via {entry.paymentMethod}
                        </span>
                      )}
                      {entry.remarks && (
                        <span className="ml-2 text-slate-400 italic text-[11px]">
                          — {entry.remarks}
                        </span>
                      )}
                    </td>

                    {/* Credit (Wages earned) */}
                    <td className="px-3 py-3 text-right font-semibold text-emerald-600">
                      {entry.credit > 0 ? `+${formatINR(entry.credit)}` : '-'}
                    </td>

                    {/* Debit (Advances & Wage payments) */}
                    <td className="px-3 py-3 text-right font-semibold text-rose-600">
                      {entry.debit > 0 ? `-${formatINR(entry.debit)}` : '-'}
                    </td>

                    {/* Running balance */}
                    <td className="py-3 pl-3 pr-6 text-right font-mono font-bold">
                      <span
                        className={
                          entry.runningBalance > 0
                            ? 'text-emerald-700'
                            : entry.runningBalance < 0
                              ? 'text-amber-700'
                              : 'text-slate-600'
                        }
                      >
                        {formatINR(entry.runningBalance)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {/* Closing summary footer row */}
            <tfoot className="border-t-2 border-slate-200 bg-slate-50 text-xs font-bold text-slate-900">
              <tr>
                <td colSpan="3" className="py-3.5 pl-6 pr-3">
                  Closing Net Balance Payable to {labourer.name}
                </td>
                <td className="px-3 py-3.5 text-right text-emerald-600 font-mono">
                  +{formatINR(summary.attendance.earnedWages)}
                </td>
                <td className="px-3 py-3.5 text-right text-rose-600 font-mono">
                  -{formatINR(summary.transactions.totalPaidOut)}
                </td>
                <td className="py-3.5 pl-3 pr-6 text-right font-mono text-sm font-black">
                  <span
                    className={
                      closingBalance > 0
                        ? 'text-emerald-700'
                        : closingBalance < 0
                          ? 'text-amber-700'
                          : 'text-slate-700'
                    }
                  >
                    {formatINR(closingBalance)}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Balance Settlement Modal */}
      <Modal
        isOpen={isSettleModalOpen}
        onClose={() => setIsSettleModalOpen(false)}
        title={`Settle Wage Balance for ${labourer.name}`}
        subtitle={`Exact net outstanding balance is ${formatINR(closingBalance)}`}
      >
        <form onSubmit={handleSettleSubmit} className="space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-semibold text-emerald-800">
              This action will record a <strong>Wage Payment</strong> transaction and bring the worker's net outstanding balance to ₹0.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
                Settlement Amount (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={settleForm.amount}
                onChange={(e) => setSettleForm({ ...settleForm, amount: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
                Disbursement Date *
              </label>
              <input
                type="date"
                required
                value={settleForm.paymentDate}
                onChange={(e) => setSettleForm({ ...settleForm, paymentDate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
                Payment Method
              </label>
              <select
                value={settleForm.paymentMethod}
                onChange={(e) => setSettleForm({ ...settleForm, paymentMethod: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
                Receipt / Ref #
              </label>
              <input
                type="text"
                placeholder="e.g. UPI-Ref-9921 or Cash Slip"
                value={settleForm.referenceNumber}
                onChange={(e) => setSettleForm({ ...settleForm, referenceNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
              Remarks
            </label>
            <input
              type="text"
              value={settleForm.remarks}
              onChange={(e) => setSettleForm({ ...settleForm, remarks: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsSettleModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={settling}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-500 disabled:opacity-50"
            >
              {settling ? 'Disbursing...' : 'Confirm Settlement & Pay'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default LabourerLedgerPage;
