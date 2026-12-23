import React, { useEffect, useState } from 'react';
import {
  Receipt,
  PlusCircle,
  Search,
  Filter,
  Download,
  Trash2,
  Wallet,
  Calendar,
  CreditCard,
  User,
  ArrowDownRight,
  ArrowUpRight
} from 'lucide-react';
import api, { formatINR, downloadCSV } from '../api/axios';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

export const TransactionsPage = () => {
  const [transactions, setTransactions] = useState([]);
  const [totals, setTotals] = useState({ advances: 0, wagePayments: 0, refundCredits: 0, netDisbursed: 0 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [typeFilter, setTypeFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');

  // Labourers for modal
  const [activeLabourers, setActiveLabourers] = useState([]);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    labourerId: '',
    transactionDate: new Date().toISOString().split('T')[0],
    type: 'Advance',
    amount: '',
    paymentMethod: 'Cash',
    referenceNumber: '',
    remarks: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Delete dialog
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    txId: null
  });

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams();
      if (typeFilter && typeFilter !== 'All') query.append('type', typeFilter);
      if (methodFilter && methodFilter !== 'All') query.append('paymentMethod', methodFilter);
      if (startDate) query.append('startDate', startDate);
      if (endDate) query.append('endDate', endDate);
      if (search) query.append('search', search);

      const res = await api.get(`/transactions?${query.toString()}`);
      if (res.data?.success) {
        setTransactions(res.data.data);
        if (res.data.totals) {
          setTotals(res.data.totals);
        }
      }
    } catch (err) {
      console.error('Failed to load transactions', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLabourers = async () => {
    try {
      const res = await api.get('/labourers?status=Active');
      if (res.data?.success) {
        setActiveLabourers(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load labourers', err);
    }
  };

  useEffect(() => {
    fetchLabourers();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTransactions();
    }, 200);
    return () => clearTimeout(timer);
  }, [typeFilter, methodFilter, startDate, endDate, search]);

  const handleOpenAdd = () => {
    setFormData({
      labourerId: activeLabourers[0]?._id || '',
      transactionDate: new Date().toISOString().split('T')[0],
      type: 'Advance',
      amount: '',
      paymentMethod: 'Cash',
      referenceNumber: '',
      remarks: ''
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');

    try {
      await api.post('/transactions', formData);
      setIsModalOpen(false);
      fetchTransactions();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to record transaction');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/transactions/${confirmDialog.txId}`);
      setConfirmDialog({ isOpen: false, txId: null });
      fetchTransactions();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete transaction');
    }
  };

  const handleExportCSV = async () => {
    try {
      const path = `/export/transactions?type=${typeFilter}&startDate=${startDate}&endDate=${endDate}`;
      await downloadCSV(path, `Transactions_${startDate || 'all'}_to_${endDate || 'all'}.csv`);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to export transactions CSV');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Financial Transactions & Advances
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Log worker advances, periodic wage disbursements, and expense reimbursements.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-500 transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Record Transaction</span>
          </button>
        </div>
      </div>

      {/* Financial Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 sm:p-4 shadow-sm min-w-0">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-700">Total Advances</p>
          <p className="mt-1 text-lg sm:text-2xl font-black text-amber-800 break-words">{formatINR(totals.advances)}</p>
          <p className="mt-1 text-[10px] sm:text-[11px] text-amber-600">Deducted against earned wages</p>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5 sm:p-4 shadow-sm min-w-0">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-indigo-700">Wage Payments</p>
          <p className="mt-1 text-lg sm:text-2xl font-black text-indigo-800 break-words">{formatINR(totals.wagePayments)}</p>
          <p className="mt-1 text-[10px] sm:text-[11px] text-indigo-600">Regular payroll disbursements</p>
        </div>

        <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 sm:p-4 shadow-sm min-w-0">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-teal-700">Refunds / Credits</p>
          <p className="mt-1 text-lg sm:text-2xl font-black text-teal-800 break-words">{formatINR(totals.refundCredits)}</p>
          <p className="mt-1 text-[10px] sm:text-[11px] text-teal-600">Site expense reimbursements</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-sm min-w-0">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">Net Disbursed</p>
          <p className="mt-1 text-lg sm:text-2xl font-black text-slate-900 break-words">{formatINR(totals.netDisbursed)}</p>
          <p className="mt-1 text-[10px] sm:text-[11px] text-slate-500">Total cash outflow</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by reference number or notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-4 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full sm:w-auto rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Types</option>
            <option value="Advance">Advance</option>
            <option value="Wage Payment">Wage Payment</option>
            <option value="Refund/Credit">Refund / Credit</option>
          </select>

          {/* Payment Method Filter */}
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="w-full sm:w-auto rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Methods</option>
            <option value="Cash">Cash</option>
            <option value="UPI">UPI</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Other">Other</option>
          </select>

          {/* Date range inputs */}
          <input
            type="date"
            aria-label="From Date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full sm:w-auto rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="date"
            aria-label="To Date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full sm:w-auto rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Transactions List (Mobile Cards + Desktop Table) */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Mobile Card View */}
        <div className="divide-y divide-slate-100 md:hidden">
          {loading ? (
            <div className="py-10 text-center text-xs text-slate-400">
              <div className="flex flex-col items-center gap-2">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                <span>Loading transactions ledger...</span>
              </div>
            </div>
          ) : transactions.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-slate-400">
              No transactions match the selected filters.
            </div>
          ) : (
            transactions.map((tx) => (
              <div key={tx._id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{tx.labourerId?.name}</p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {tx.transactionDate} · {tx.labourerId?.labourerId}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-black shrink-0 ${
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

                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <StatusBadge status={tx.type} size="xs" />
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                      {tx.paymentMethod}
                    </span>
                    {tx.referenceNumber && (
                      <span className="font-mono text-[10px] text-slate-500 truncate">
                        #{tx.referenceNumber}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setConfirmDialog({ isOpen: true, txId: tx._id })}
                    title="Delete Transaction"
                    className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {tx.remarks && (
                  <p className="text-[11px] text-slate-500 italic">{tx.remarks}</p>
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
                <th className="px-3 py-3.5">Transaction Type</th>
                <th className="px-3 py-3.5">Amount (₹)</th>
                <th className="px-3 py-3.5">Method</th>
                <th className="px-3 py-3.5">Reference No.</th>
                <th className="px-3 py-3.5">Remarks</th>
                <th className="py-3.5 pl-3 pr-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                      <span>Loading transactions ledger...</span>
                    </div>
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    No transactions match the selected filters.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 pl-6 pr-3 font-semibold text-slate-900">
                      {tx.transactionDate}
                    </td>

                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{tx.labourerId?.name}</span>
                        <span className="font-mono text-[10px] text-slate-500">
                          {tx.labourerId?.labourerId}
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-3.5">
                      <StatusBadge status={tx.type} size="xs" />
                    </td>

                    <td className="px-3 py-3.5 font-bold">
                      <span
                        className={
                          tx.type === 'Advance'
                            ? 'text-amber-600'
                            : tx.type === 'Wage Payment'
                            ? 'text-indigo-600'
                            : 'text-teal-600'
                        }
                      >
                        {formatINR(tx.amount)}
                      </span>
                    </td>

                    <td className="px-3 py-3.5 font-medium text-slate-700">
                      {tx.paymentMethod}
                    </td>

                    <td className="px-3 py-3.5 font-mono text-[11px] text-slate-600">
                      {tx.referenceNumber || '-'}
                    </td>

                    <td className="px-3 py-3.5 text-slate-500 text-[11px] max-w-xs truncate">
                      {tx.remarks || '-'}
                    </td>

                    <td className="py-3.5 pl-3 pr-6 text-right">
                      <button
                        onClick={() => setConfirmDialog({ isOpen: true, txId: tx._id })}
                        title="Delete Transaction"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Transaction Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Financial Transaction"
        subtitle="Log advances or wage settlement payouts directly"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
              Select Labourer *
            </label>
            <select
              required
              value={formData.labourerId}
              onChange={(e) => setFormData({ ...formData, labourerId: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">-- Choose Labourer --</option>
              {activeLabourers.map((lab) => (
                <option key={lab._id} value={lab._id}>
                  {lab.labourerId} - {lab.name} (Net: {formatINR(lab.closingBalance)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
                Transaction Type *
              </label>
              <select
                required
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                <option value="Advance">Advance (Paid in advance)</option>
                <option value="Wage Payment">Wage Payment (Wage payout)</option>
                <option value="Refund/Credit">Refund / Credit (Worker reimbursement)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
                Amount (₹ INR) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="1000.00"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
                Transaction Date *
              </label>
              <input
                type="date"
                required
                value={formData.transactionDate}
                onChange={(e) => setFormData({ ...formData, transactionDate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
                Payment Method
              </label>
              <select
                value={formData.paymentMethod}
                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
              Reference / Receipt # (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. UPI-Ref-9921 or Cash Slip"
              value={formData.referenceNumber}
              onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
              Remarks
            </label>
            <textarea
              rows="2"
              placeholder="Purpose or notes on payment..."
              value={formData.remarks}
              onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50"
            >
              {submitting ? 'Recording...' : 'Save Transaction'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false, txId: null })}
        onConfirm={handleDelete}
        title="Delete Transaction?"
        message="Deleting this transaction will remove it from the labourer's ledger and recalculate their running balance. Are you sure?"
        type="danger"
        confirmText="Delete Transaction"
      />
    </div>
  );
};

export default TransactionsPage;
