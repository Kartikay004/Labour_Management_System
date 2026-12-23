import React, { useEffect, useState } from 'react';
import {
  CalendarCheck2,
  Calendar,
  Save,
  CheckCheck,
  XCircle,
  Clock,
  History,
  Filter,
  User,
  ArrowRight,
  Sparkles,
  Info
} from 'lucide-react';
import api, { formatINR } from '../api/axios';
import StatusBadge from '../components/StatusBadge';

export const AttendancePage = () => {
  const [activeTab, setActiveTab] = useState('mark'); // 'mark' | 'history'

  // Mark tab state
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [roster, setRoster] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');

  // History tab state
  const [historyRecords, setHistoryRecords] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyFilter, setHistoryFilter] = useState({
    startDate: '',
    endDate: todayStr,
    status: '',
    labourerId: ''
  });
  const [labourersList, setLabourersList] = useState([]);

  // Fetch Attendance Roster for selected date
  const fetchRoster = async (date) => {
    try {
      setLoading(true);
      setSaveSuccessMsg('');
      const res = await api.get(`/attendance/date/${date}`);
      if (res.data?.success) {
        setRoster(res.data.data.roster);
        setMetrics(res.data.data.metrics);
      }
    } catch (err) {
      console.error('Failed to load roster', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoster(selectedDate);
  }, [selectedDate]);

  // Load active labourers for history filter dropdown
  useEffect(() => {
    api.get('/labourers?status=All').then((res) => {
      if (res.data?.success) {
        setLabourersList(res.data.data);
      }
    });
  }, []);

  // Bulk actions on roster
  const handleBulkSetStatus = (newStatus) => {
    setRoster((prev) =>
      prev.map((worker) => {
        let payableDays = 0;
        if (newStatus === 'Present') payableDays = 1.0;
        else if (newStatus === 'Half Day') payableDays = 0.5;

        const earnedAmount = payableDays * Number(worker.wageSnapshot || worker.defaultDailyWage);

        return {
          ...worker,
          status: newStatus,
          payableDays,
          earnedAmount,
          isMarked: true
        };
      })
    );
  };

  // Change individual worker status
  const handleWorkerStatusChange = (index, newStatus) => {
    setRoster((prev) => {
      const updated = [...prev];
      const worker = updated[index];

      let payableDays = 0;
      if (newStatus === 'Present') payableDays = 1.0;
      else if (newStatus === 'Half Day') payableDays = 0.5;

      const earnedAmount = payableDays * Number(worker.wageSnapshot || worker.defaultDailyWage);

      updated[index] = {
        ...worker,
        status: newStatus,
        payableDays,
        earnedAmount,
        isMarked: true
      };
      return updated;
    });
  };

  // Change individual worker wage snapshot
  const handleWageSnapshotChange = (index, newWage) => {
    setRoster((prev) => {
      const updated = [...prev];
      const worker = updated[index];
      const wage = Number(newWage) || 0;
      const earnedAmount = (worker.payableDays || 0) * wage;

      updated[index] = {
        ...worker,
        wageSnapshot: wage,
        earnedAmount
      };
      return updated;
    });
  };

  // Change individual worker remarks
  const handleRemarksChange = (index, text) => {
    setRoster((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        remarks: text
      };
      return updated;
    });
  };

  // Save Attendance
  const handleSaveAttendance = async () => {
    setSaving(true);
    setSaveSuccessMsg('');

    try {
      // Filter out workers that are unmarked (or convert them to Absent)
      const recordsToSave = roster.map((w) => ({
        labourerId: w.labourerId,
        status: w.status === 'Unmarked' ? 'Absent' : w.status,
        wageSnapshot: Number(w.wageSnapshot || w.defaultDailyWage),
        remarks: w.remarks || ''
      }));

      const res = await api.post('/attendance/bulk', {
        attendanceDate: selectedDate,
        records: recordsToSave
      });

      if (res.data?.success) {
        setSaveSuccessMsg(`Attendance saved successfully for ${res.data.data.totalProcessed} workers!`);
        fetchRoster(selectedDate);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  // History Tab Fetch
  const fetchHistory = async () => {
    try {
      setHistoryLoading(true);
      const query = new URLSearchParams();
      if (historyFilter.startDate) query.append('startDate', historyFilter.startDate);
      if (historyFilter.endDate) query.append('endDate', historyFilter.endDate);
      if (historyFilter.status) query.append('status', historyFilter.status);
      if (historyFilter.labourerId) query.append('labourerId', historyFilter.labourerId);

      const res = await api.get(`/attendance/history?${query.toString()}`);
      if (res.data?.success) {
        setHistoryRecords(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch attendance history', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
    }
  }, [activeTab, historyFilter]);

  // Compute live totals for current state
  const currentTotalEarned = roster.reduce((sum, w) => sum + (Number(w.earnedAmount) || 0), 0);
  const presentCount = roster.filter((w) => w.status === 'Present').length;
  const halfDayCount = roster.filter((w) => w.status === 'Half Day').length;
  const absentCount = roster.filter((w) => w.status === 'Absent').length;
  const unmarkedCount = roster.filter((w) => w.status === 'Unmarked').length;

  return (
    <div className="space-y-6">
      {/* Header and Mode Tabs */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Daily Attendance & Wage Marking
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Record worker attendance with full/half day multipliers and wage rate snapshots.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex rounded-xl bg-slate-200/70 p-1 w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('mark')}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg px-3 sm:px-4 py-2 text-xs font-bold transition-all ${activeTab === 'mark'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <CalendarCheck2 className="h-4 w-4 shrink-0" />
            <span className="truncate">Mark Daily Roster</span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg px-3 sm:px-4 py-2 text-xs font-bold transition-all ${activeTab === 'history'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <History className="h-4 w-4 shrink-0" />
            <span className="truncate">Attendance History</span>
          </button>
        </div>
      </div>

      {activeTab === 'mark' ? (
        <>
          {/* Date Selector & Bulk Controls Bar */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
            {/* Date Picker */}
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Attendance Date:
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSelectedDate(todayStr)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  const y = new Date();
                  y.setDate(y.getDate() - 1);
                  setSelectedDate(y.toISOString().split('T')[0]);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Yesterday
              </button>
            </div>

            {/* Bulk Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-400 mr-1 hidden sm:inline">Bulk:</span>
              <button
                type="button"
                onClick={() => handleBulkSetStatus('Present')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Mark All Present</span>
              </button>

              <button
                type="button"
                onClick={() => handleBulkSetStatus('Absent')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Mark All Absent</span>
              </button>

              <button
                type="button"
                onClick={handleSaveAttendance}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-500 disabled:opacity-50 transition-colors"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? 'Saving...' : 'Save Attendance'}</span>
              </button>
            </div>
          </div>

          {/* Success message banner */}
          {saveSuccessMsg && (
            <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs font-semibold text-emerald-800">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                <span>{saveSuccessMsg}</span>
              </div>
              <button
                onClick={() => setSaveSuccessMsg('')}
                className="text-emerald-600 hover:text-emerald-800"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Day Metrics Summary Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Active</p>
              <p className="mt-1 text-xl font-extrabold text-slate-900">{roster.length}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Present (1.0)</p>
              <p className="mt-1 text-xl font-extrabold text-emerald-700">{presentCount}</p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Half Day (0.5)</p>
              <p className="mt-1 text-xl font-extrabold text-amber-700">{halfDayCount}</p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Absent (0.0)</p>
              <p className="mt-1 text-xl font-extrabold text-rose-700">{absentCount}</p>
            </div>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 shadow-sm col-span-2 sm:col-span-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Wages For Day</p>
              <p className="mt-1 text-xl font-extrabold text-indigo-700">{formatINR(currentTotalEarned)}</p>
            </div>
          </div>

          {/* Roster List (Mobile Cards + Desktop Table) */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* Mobile Card View */}
            <div className="divide-y divide-slate-100 md:hidden">
              {loading ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  <div className="flex flex-col items-center gap-2">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                    <span>Loading daily roster for {selectedDate}...</span>
                  </div>
                </div>
              ) : roster.length === 0 ? (
                <div className="py-10 px-4 text-center text-xs text-slate-400">
                  No active labourers configured. Add labourers in the Labourers Directory.
                </div>
              ) : (
                roster.map((worker, idx) => (
                  <div
                    key={worker.labourerId}
                    className={`p-4 space-y-3 ${worker.status === 'Present'
                      ? 'bg-emerald-50/30'
                      : worker.status === 'Half Day'
                        ? 'bg-amber-50/30'
                        : worker.status === 'Absent'
                          ? 'bg-rose-50/30'
                          : ''
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                          {worker.name[0]}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{worker.name}</p>
                          <span className="font-mono text-[10px] text-slate-500">{worker.code}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[10px] font-semibold uppercase text-slate-400">Earned</p>
                        <p className="text-sm font-extrabold text-slate-900">{formatINR(worker.earnedAmount)}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { label: 'Present', val: 'Present', color: 'emerald' },
                        { label: 'Half Day', val: 'Half Day', color: 'amber' },
                        { label: 'Absent', val: 'Absent', color: 'rose' }
                      ].map((btn) => {
                        const active = worker.status === btn.val;
                        return (
                          <button
                            key={btn.val}
                            type="button"
                            onClick={() => handleWorkerStatusChange(idx, btn.val)}
                            className={`rounded-lg py-2 text-xs font-bold transition-all ${active
                              ? btn.color === 'emerald'
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : btn.color === 'amber'
                                  ? 'bg-amber-500 text-white shadow-sm'
                                  : 'bg-rose-600 text-white shadow-sm'
                              : 'bg-slate-100 text-slate-600'
                              }`}
                          >
                            {btn.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-xs text-slate-400">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="0"
                          aria-label="Wage rate"
                          value={worker.wageSnapshot ?? worker.defaultDailyWage}
                          onChange={(e) => handleWageSnapshotChange(idx, e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-6 pr-2.5 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Remarks (e.g. Overtime 1 hr...)"
                        value={worker.remarks || ''}
                        onChange={(e) => handleRemarksChange(idx, e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-3.5 pl-6 pr-3">Labourer</th>
                    <th className="px-3 py-3.5 text-center">Status Toggle</th>
                    <th className="px-3 py-3.5">Wage Rate (₹/day)</th>
                    <th className="px-3 py-3.5">Earned Today</th>
                    <th className="py-3.5 pl-3 pr-6">Supervisor Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan="5" className="py-12 text-center text-slate-400">
                        <div className="flex flex-col items-center gap-2">
                          <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                          <span>Loading daily roster for {selectedDate}...</span>
                        </div>
                      </td>
                    </tr>
                  ) : roster.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-12 text-center text-slate-400">
                        No active labourers configured. Add labourers in the Labourers Directory.
                      </td>
                    </tr>
                  ) : (
                    roster.map((worker, idx) => (
                      <tr
                        key={worker.labourerId}
                        className={`transition-colors ${worker.status === 'Present'
                          ? 'bg-emerald-50/20 hover:bg-emerald-50/40'
                          : worker.status === 'Half Day'
                            ? 'bg-amber-50/20 hover:bg-amber-50/40'
                            : worker.status === 'Absent'
                              ? 'bg-rose-50/20 hover:bg-rose-50/40'
                              : 'hover:bg-slate-50/70'
                          }`}
                      >
                        {/* Worker Identity */}
                        <td className="py-3 pl-6 pr-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                              {worker.name[0]}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">{worker.name}</p>
                              <span className="font-mono text-[10px] text-slate-500">
                                {worker.code}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Status Toggle Pills */}
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            {[
                              { label: 'Present', val: 'Present', color: 'emerald' },
                              { label: 'Half Day', val: 'Half Day', color: 'amber' },
                              { label: 'Absent', val: 'Absent', color: 'rose' }
                            ].map((btn) => {
                              const active = worker.status === btn.val;
                              return (
                                <button
                                  key={btn.val}
                                  type="button"
                                  onClick={() => handleWorkerStatusChange(idx, btn.val)}
                                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${active
                                    ? btn.color === 'emerald'
                                      ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30 ring-2 ring-emerald-600/20'
                                      : btn.color === 'amber'
                                        ? 'bg-amber-500 text-white shadow-sm shadow-amber-500/30 ring-2 ring-amber-500/20'
                                        : 'bg-rose-600 text-white shadow-sm shadow-rose-600/30 ring-2 ring-rose-600/20'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                >
                                  {btn.label}
                                </button>
                              );
                            })}
                          </div>
                        </td>

                        {/* Daily Wage Snapshot (Editable) */}
                        <td className="px-3 py-3">
                          <div className="relative w-28">
                            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-slate-400">
                              ₹
                            </span>
                            <input
                              type="number"
                              min="0"
                              value={worker.wageSnapshot ?? worker.defaultDailyWage}
                              onChange={(e) => handleWageSnapshotChange(idx, e.target.value)}
                              className="w-full rounded-lg border border-slate-200 bg-white py-1 pl-6 pr-2 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                            />
                          </div>
                        </td>

                        {/* Earned Amount */}
                        <td className="px-3 py-3 font-bold text-slate-900">
                          {formatINR(worker.earnedAmount)}
                        </td>

                        {/* Remarks */}
                        <td className="py-3 pl-3 pr-6">
                          <input
                            type="text"
                            placeholder="e.g. Overtime 1 hr, Rain delay..."
                            value={worker.remarks || ''}
                            onChange={(e) => handleRemarksChange(idx, e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Bottom Save Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 sm:px-6 py-4">
              <div className="text-xs text-slate-500">
                <span>Total Earned for {selectedDate}: </span>
                <span className="font-bold text-slate-900">{formatINR(currentTotalEarned)}</span>
              </div>
              <button
                type="button"
                onClick={handleSaveAttendance}
                disabled={saving}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 sm:py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-50 transition-colors"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? 'Saving...' : 'Save & Commit Attendance'}</span>
              </button>
            </div>
          </div>
        </>
      ) : (
        /* History Tab */
        <div className="space-y-4">
          {/* History Filters */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={historyFilter.startDate}
                onChange={(e) => setHistoryFilter({ ...historyFilter, startDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 p-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                End Date
              </label>
              <input
                type="date"
                value={historyFilter.endDate}
                onChange={(e) => setHistoryFilter({ ...historyFilter, endDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 p-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Status
              </label>
              <select
                value={historyFilter.status}
                onChange={(e) => setHistoryFilter({ ...historyFilter, status: e.target.value })}
                className="w-full rounded-xl border border-slate-200 p-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value="Present">Present</option>
                <option value="Half Day">Half Day</option>
                <option value="Absent">Absent</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Worker
              </label>
              <select
                value={historyFilter.labourerId}
                onChange={(e) => setHistoryFilter({ ...historyFilter, labourerId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 p-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">All Workers</option>
                {labourersList.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.labourerId} - {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* History Records (Mobile Cards + Desktop Table) */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* Mobile Card View */}
            <div className="divide-y divide-slate-100 md:hidden">
              {historyLoading ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  <div className="flex flex-col items-center gap-2">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                    <span>Loading attendance logs...</span>
                  </div>
                </div>
              ) : historyRecords.length === 0 ? (
                <div className="py-10 px-4 text-center text-xs text-slate-400">
                  No attendance records found for the selected date range.
                </div>
              ) : (
                historyRecords.map((r) => (
                  <div key={r._id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{r.labourerId?.name}</p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {r.attendanceDate} · {r.labourerId?.labourerId}
                        </p>
                      </div>
                      <StatusBadge status={r.status} size="xs" />
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center">
                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-400">Rate</p>
                        <p className="text-xs font-semibold text-slate-700">₹{r.wageSnapshot}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-400">Earned</p>
                        <p className="text-xs font-bold text-slate-900">{formatINR(r.earnedAmount)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-400">Taken</p>
                        <p className={`text-xs font-bold ${r.moneyTaken > 0 ? 'text-amber-700' : 'text-slate-400'}`}>
                          {r.moneyTaken > 0 ? formatINR(r.moneyTaken) : '-'}
                        </p>
                      </div>
                    </div>

                    {r.moneyTaken > 0 && (
                      <p className="text-[11px] text-slate-500">
                        {r.advanceTaken > 0 && r.wagePaid > 0
                          ? `Taken: ${formatINR(r.advanceTaken)} Adv · ${formatINR(r.wagePaid)} Paid`
                          : r.moneyTakenDetails?.length === 1
                            ? `Taken: ${r.moneyTakenDetails[0].type} · ${r.moneyTakenDetails[0].paymentMethod}`
                            : r.advanceTaken > 0
                              ? 'Taken: Advance'
                              : 'Taken: Wage Payment'}
                      </p>
                    )}

                    {r.remarks && (
                      <p className="text-[11px] text-slate-500 italic">Note: {r.remarks}</p>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-3.5 pl-6 pr-3">Date</th>
                    <th className="px-3 py-3.5">Labourer</th>
                    <th className="px-3 py-3.5">Status</th>
                    <th className="px-3 py-3.5">Payable Days</th>
                    <th className="px-3 py-3.5">Wage Snapshot</th>
                    <th className="px-3 py-3.5">Earned</th>
                    <th className="px-3 py-3.5">Money Taken</th>
                    <th className="py-3.5 pl-3 pr-6">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {historyLoading ? (
                    <tr>
                      <td colSpan="8" className="py-12 text-center text-slate-400">
                        <div className="flex flex-col items-center gap-2">
                          <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                          <span>Loading attendance logs...</span>
                        </div>
                      </td>
                    </tr>
                  ) : historyRecords.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="py-12 text-center text-slate-400">
                        No attendance records found for the selected date range.
                      </td>
                    </tr>
                  ) : (
                    historyRecords.map((r) => (
                      <tr key={r._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 pl-6 pr-3 font-semibold text-slate-900">
                          {r.attendanceDate}
                        </td>
                        <td className="px-3 py-3">
                          <span className="font-bold text-slate-900">{r.labourerId?.name}</span>
                          <span className="ml-2 font-mono text-[10px] text-slate-500">
                            {r.labourerId?.labourerId}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={r.status} size="xs" />
                        </td>
                        <td className="px-3 py-3 font-medium text-slate-600">
                          {r.payableDays}
                        </td>
                        <td className="px-3 py-3 text-slate-700">
                          ₹{r.wageSnapshot}/day
                        </td>
                        <td className="px-3 py-3 font-bold text-slate-900">
                          {formatINR(r.earnedAmount)}
                        </td>
                        <td className="px-3 py-3">
                          {r.moneyTaken > 0 ? (
                            <div
                              title={r.moneyTakenDetails
                                ?.map(
                                  (d) =>
                                    `${d.type}: ${formatINR(d.amount)} (${d.paymentMethod})${d.remarks ? ` - ${d.remarks}` : ''}`
                                )
                                .join('\n')}
                            >
                              <span className="font-bold text-amber-700">
                                {formatINR(r.moneyTaken)}
                              </span>
                              <p className="text-[10px] text-slate-500">
                                {r.advanceTaken > 0 && r.wagePaid > 0
                                  ? `${formatINR(r.advanceTaken)} Adv · ${formatINR(r.wagePaid)} Paid`
                                  : r.moneyTakenDetails?.length === 1
                                    ? `${r.moneyTakenDetails[0].type} · ${r.moneyTakenDetails[0].paymentMethod}`
                                    : r.advanceTaken > 0
                                      ? 'Advance'
                                      : 'Wage Payment'}
                              </p>
                            </div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-3 pl-3 pr-6 text-slate-500 text-[11px]">
                          {r.remarks || '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendancePage;
