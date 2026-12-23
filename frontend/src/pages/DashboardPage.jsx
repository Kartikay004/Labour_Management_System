import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  CalendarCheck,
  Wallet,
  TrendingDown,
  TrendingUp,
  AlertCircle,
  PlusCircle,
  Calendar,
  ArrowRight,
  HardHat,
  Receipt,
  CheckCircle2,
  Clock,
  ArrowUpRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  Legend
} from 'recharts';
import api, { formatINR } from '../api/axios';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';

export const DashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rangePreset, setRangePreset] = useState('thisMonth');

  // Quick transaction modal state
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [activeLabourers, setActiveLabourers] = useState([]);
  const [txForm, setTxForm] = useState({
    labourerId: '',
    transactionDate: new Date().toISOString().split('T')[0],
    type: 'Advance',
    amount: '',
    paymentMethod: 'Cash',
    referenceNumber: '',
    remarks: ''
  });
  const [txSubmitting, setTxSubmitting] = useState(false);

  const navigate = useNavigate();

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/dashboard');
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveLabourers = async () => {
    try {
      const res = await api.get('/labourers?status=Active');
      if (res.data?.success) {
        setActiveLabourers(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load labourers for quick transaction', err);
    }
  };

  useEffect(() => {
    fetchDashboard();
    fetchActiveLabourers();
  }, []);

  const handleCreateTx = async (e) => {
    e.preventDefault();
    setTxSubmitting(true);
    try {
      await api.post('/transactions', txForm);
      setIsTxModalOpen(false);
      setTxForm({
        labourerId: '',
        transactionDate: new Date().toISOString().split('T')[0],
        type: 'Advance',
        amount: '',
        paymentMethod: 'Cash',
        referenceNumber: '',
        remarks: ''
      });
      fetchDashboard();
    } catch (err) {
      alert(err.response?.data?.message || 'Error recording transaction');
    } finally {
      setTxSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
          <p className="text-xs font-semibold text-slate-500">Loading site metrics & ledger...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-800">
        <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
        <h3 className="mt-2 text-sm font-bold">Failed to initialize dashboard</h3>
        <p className="mt-1 text-xs">{error}</p>
        <button
          onClick={fetchDashboard}
          className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  const {
    labourers,
    today,
    periodSummary,
    systemTotals,
    charts,
    recentTransactions,
    todayAttendance
  } = data;

  return (
    <div className="space-y-6">
      {/* Welcome Banner & Quick Action Buttons */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Worksite Overview
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Real-time tracking of site personnel, daily wages earned, advances given, and pending balance.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
          <button
            onClick={() => navigate('/attendance')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-500 transition-colors"
          >
            <CalendarCheck className="h-4 w-4" />
            <span>Mark Daily Attendance</span>
          </button>

          <button
            onClick={() => setIsTxModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
          >
            <Wallet className="h-4 w-4 text-emerald-600" />
            <span>Record Advance / Payment</span>
          </button>
        </div>
      </div>

      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Labour Force"
          value={labourers.active}
          subtitle={`${labourers.archived} archived workers`}
          icon={Users}
          color="indigo"
          onClick={() => navigate('/labourers')}
        />

        <StatCard
          title="Today's Attendance"
          value={`${today.present + today.halfDay}/${labourers.active}`}
          subtitle={`${today.present} Full · ${today.halfDay} Half · ${today.absent} Absent`}
          icon={CalendarCheck}
          color={today.present > 0 ? 'emerald' : 'amber'}
          badge={today.totalMarked === labourers.active ? 'All Marked' : `${labourers.active - today.totalMarked} Unmarked`}
          onClick={() => navigate('/attendance')}
        />

        <StatCard
          title="Total Outstanding Wages"
          value={formatINR(systemTotals.outstandingWages)}
          subtitle="Net wage balance owed to workers"
          icon={TrendingUp}
          color="emerald"
          badge="Company Payable"
          onClick={() => navigate('/reports')}
        />

        <StatCard
          title="Advances & Excess Paid"
          value={formatINR(systemTotals.excessPaidWages)}
          subtitle="Excess advance drawn by workers"
          icon={TrendingDown}
          color="amber"
          badge="Advance Due"
          onClick={() => navigate('/transactions?type=Advance')}
        />
      </div>

      {/* Period Financial Metrics Strip */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Period Financial Summary</h2>
            <p className="text-xs text-slate-500">Current calendar month activity</p>
          </div>
          <Link
            to="/reports"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <span>View Consolidated Master Payroll Sheet</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3 sm:p-3.5 min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Days Worked</p>
            <p className="mt-1 text-base sm:text-lg font-bold text-slate-900 break-words">{periodSummary.payableDays} Days</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 sm:p-3.5 min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Gross Wages Earned</p>
            <p className="mt-1 text-base sm:text-lg font-bold text-slate-900 break-words">{formatINR(periodSummary.earnedWages)}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 sm:p-3.5 min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Advances Disbursed</p>
            <p className="mt-1 text-base sm:text-lg font-bold text-amber-600 break-words">{formatINR(periodSummary.advances)}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 sm:p-3.5 min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Wages Paid Out</p>
            <p className="mt-1 text-base sm:text-lg font-bold text-indigo-600 break-words">{formatINR(periodSummary.wagePayments)}</p>
          </div>
        </div>
      </div>

      {/* Interactive Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Attendance Trend Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Daily Attendance Trends</h2>
              <p className="text-xs text-slate-500">Present vs Half Day vs Absent</p>
            </div>
            <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 shrink-0">
              Last 14 Days
            </span>
          </div>

          <div className="h-56 sm:h-64 w-full">
            {charts?.attendanceTrend?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.attendanceTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(val) => val.slice(5)}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Bar dataKey="present" name="Present" fill="#10b981" radius={[4, 4, 0, 0]} stackId="a" />
                  <Bar dataKey="halfDay" name="Half Day" fill="#f59e0b" radius={[0, 0, 0, 0]} stackId="a" />
                  <Bar dataKey="absent" name="Absent" fill="#f43f5e" radius={[4, 4, 0, 0]} stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No attendance trend records for this period.
              </div>
            )}
          </div>
        </div>

        {/* Daily Financial Trend Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Daily Financial Trend</h2>
              <p className="text-xs text-slate-500">Wages Earned vs Payouts Made (₹)</p>
            </div>
            <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 shrink-0">
              INR Cashflow
            </span>
          </div>

          <div className="h-56 sm:h-64 w-full">
            {charts?.financialTrend?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.financialTrend} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorEarned" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="colorPaid" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(val) => val.slice(5)}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0', fontSize: '12px' }}
                    formatter={(val) => formatINR(val)}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Area
                    type="monotone"
                    dataKey="earned"
                    name="Earned Wages"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorEarned)"
                  />
                  <Area
                    type="monotone"
                    dataKey="paid"
                    name="Paid Disbursed"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorPaid)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No financial activity recorded in this period.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tables Row: Today's Attendance Roster & Recent Transactions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Today's Marked Attendance */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Today's Site Attendance</h2>
              <p className="text-xs text-slate-500">{today.date}</p>
            </div>
            <Link
              to="/attendance"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
            >
              <span>Full Attendance Sheet</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-3 divide-y divide-slate-100">
            {todayAttendance?.length > 0 ? (
              todayAttendance.map((att) => (
                <div key={att._id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                      {att.labourerId?.name ? att.labourerId.name[0] : 'W'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{att.labourerId?.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono truncate">{att.labourerId?.labourerId}</p>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 sm:gap-3 shrink-0">
                    <StatusBadge status={att.status} size="xs" />
                    <span className="text-xs font-semibold text-slate-900 text-right whitespace-nowrap">
                      {formatINR(att.earnedAmount)}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-slate-400">
                No attendance marked yet for today ({today.date}).
                <div className="mt-2">
                  <button
                    onClick={() => navigate('/attendance')}
                    className="rounded-lg bg-indigo-50 px-3 py-1.5 font-semibold text-indigo-600 hover:bg-indigo-100"
                  >
                    Mark Today's Roster Now
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Recent Transactions Feed */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Recent Advances & Payouts</h2>
              <p className="text-xs text-slate-500">Live payment transactions</p>
            </div>
            <Link
              to="/transactions"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-3 divide-y divide-slate-100">
            {recentTransactions?.length > 0 ? (
              recentTransactions.map((tx) => (
                <div key={tx._id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        tx.type === 'Advance'
                          ? 'bg-amber-100 text-amber-700'
                          : tx.type === 'Wage Payment'
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-teal-100 text-teal-700'
                      }`}
                    >
                      <Receipt className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{tx.labourerId?.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {tx.transactionDate} · {tx.paymentMethod}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 sm:gap-3 shrink-0">
                    <StatusBadge status={tx.type} size="xs" />
                    <span
                      className={`text-xs font-bold text-right whitespace-nowrap ${
                        tx.type === 'Advance'
                          ? 'text-amber-600'
                          : tx.type === 'Wage Payment'
                          ? 'text-indigo-600'
                          : 'text-teal-600'
                      }`}
                    >
                      {formatINR(tx.amount)}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-slate-400">
                No recent payment transactions recorded.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Advance / Payment Modal */}
      <Modal
        isOpen={isTxModalOpen}
        onClose={() => setIsTxModalOpen(false)}
        title="Record New Transaction"
        subtitle="Issue an advance or disburse wage payments directly"
      >
        <form onSubmit={handleCreateTx} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
              Select Labourer *
            </label>
            <select
              required
              value={txForm.labourerId}
              onChange={(e) => setTxForm({ ...txForm, labourerId: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">-- Choose Labourer --</option>
              {activeLabourers.map((lab) => (
                <option key={lab._id} value={lab._id}>
                  {lab.labourerId} - {lab.name} (Current Net: {formatINR(lab.closingBalance)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
                Transaction Type *
              </label>
              <select
                required
                value={txForm.type}
                onChange={(e) => setTxForm({ ...txForm, type: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              >
                <option value="Advance">Advance</option>
                <option value="Wage Payment">Wage Payment</option>
                <option value="Refund/Credit">Refund / Credit</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
                Amount (INR ₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                placeholder="500.00"
                value={txForm.amount}
                onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
                Date *
              </label>
              <input
                type="date"
                required
                value={txForm.transactionDate}
                onChange={(e) => setTxForm({ ...txForm, transactionDate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
                Payment Method
              </label>
              <select
                value={txForm.paymentMethod}
                onChange={(e) => setTxForm({ ...txForm, paymentMethod: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
              Reference / Receipt No. (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. UPI-Ref-9921 or Cash Slip #22"
              value={txForm.referenceNumber}
              onChange={(e) => setTxForm({ ...txForm, referenceNumber: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
              Remarks
            </label>
            <textarea
              rows="2"
              placeholder="Notes or reason for payment..."
              value={txForm.remarks}
              onChange={(e) => setTxForm({ ...txForm, remarks: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsTxModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={txSubmitting}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50"
            >
              {txSubmitting ? 'Recording...' : 'Save Transaction'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DashboardPage;
