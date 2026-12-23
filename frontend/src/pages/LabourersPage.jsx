import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  Eye,
  Edit2,
  Archive,
  RotateCcw,
  Trash2,
  Wallet,
  ArrowRight,
  MapPin,
  Calendar,
  AlertCircle,
  FileSpreadsheet
} from 'lucide-react';
import api, { formatINR } from '../api/axios';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

export const LabourersPage = () => {
  const [labourers, setLabourers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Active');
  const [sortBy, setSortBy] = useState('name');
  const [order, setOrder] = useState('asc');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedLabourer, setSelectedLabourer] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    defaultDailyWage: '',
    joiningDate: new Date().toISOString().split('T')[0],
    address: '',
    remarks: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Confirmation dialogs
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'warning',
    confirmText: 'Confirm',
    onConfirm: () => { }
  });

  // Quick transaction modal
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [txTargetLab, setTxTargetLab] = useState(null);
  const [txForm, setTxForm] = useState({
    type: 'Advance',
    amount: '',
    transactionDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'Cash',
    referenceNumber: '',
    remarks: ''
  });

  const navigate = useNavigate();

  const fetchLabourers = async () => {
    try {
      setLoading(true);
      const res = await api.get(
        `/labourers?search=${encodeURIComponent(search)}&status=${statusFilter}&sortBy=${sortBy}&order=${order}`
      );
      if (res.data?.success) {
        setLabourers(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load labourers', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLabourers();
    }, 200);
    return () => clearTimeout(timer);
  }, [search, statusFilter, sortBy, order]);

  // Open Create Modal
  const handleOpenAdd = () => {
    setFormData({
      name: '',
      defaultDailyWage: '',
      joiningDate: new Date().toISOString().split('T')[0],
      address: '',
      remarks: ''
    });
    setFormError('');
    setIsAddModalOpen(true);
  };

  // Submit Create
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');

    try {
      await api.post('/labourers', formData);
      setIsAddModalOpen(false);
      fetchLabourers();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to register labourer');
    } finally {
      setSubmitting(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (lab) => {
    setSelectedLabourer(lab);
    setFormData({
      name: lab.name,
      defaultDailyWage: lab.defaultDailyWage,
      joiningDate: lab.joiningDate,
      address: lab.address || '',
      remarks: lab.remarks || ''
    });
    setFormError('');
    setIsEditModalOpen(true);
  };

  // Submit Edit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');

    try {
      await api.put(`/labourers/${selectedLabourer._id}`, formData);
      setIsEditModalOpen(false);
      setSelectedLabourer(null);
      fetchLabourers();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to update labourer');
    } finally {
      setSubmitting(false);
    }
  };

  // Archive / Restore
  const handleToggleArchive = (lab) => {
    const isArchiving = lab.status === 'Active';
    setConfirmDialog({
      isOpen: true,
      title: isArchiving ? `Archive ${lab.name}?` : `Restore ${lab.name}?`,
      message: isArchiving
        ? `Archiving ${lab.name} (${lab.labourerId}) removes them from daily attendance roster while safely preserving all historical attendance and transaction records.`
        : `Restore ${lab.name} (${lab.labourerId}) back to the active site roster?`,
      type: isArchiving ? 'warning' : 'info',
      confirmText: isArchiving ? 'Archive Worker' : 'Restore Worker',
      onConfirm: async () => {
        try {
          const endpoint = isArchiving
            ? `/labourers/${lab._id}/archive`
            : `/labourers/${lab._id}/restore`;
          await api.patch(endpoint);
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          fetchLabourers();
        } catch (err) {
          alert(err.response?.data?.message || 'Action failed');
        }
      }
    });
  };

  // Delete Check & Action
  const handleDeleteCheck = async (lab) => {
    try {
      const res = await api.get(`/labourers/${lab._id}/deletion-check`);
      const check = res.data?.data;

      if (!check?.canPermanentlyDelete) {
        setConfirmDialog({
          isOpen: true,
          title: `Cannot Delete ${lab.name}`,
          message: `This labourer has ${check.attendanceCount} attendance records and ${check.transactionCount} financial transactions. Deleting them would corrupt historical payroll logs. Please use 'Archive' instead to preserve financial records.`,
          type: 'danger',
          confirmText: 'Archive Instead',
          onConfirm: async () => {
            await api.patch(`/labourers/${lab._id}/archive`);
            setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
            fetchLabourers();
          }
        });
      } else {
        setConfirmDialog({
          isOpen: true,
          title: `Delete Worker ${lab.name}?`,
          message: `This worker has 0 attendance records and 0 transactions. Are you sure you want to permanently delete them?`,
          type: 'danger',
          confirmText: 'Permanently Delete',
          onConfirm: async () => {
            await api.delete(`/labourers/${lab._id}`);
            setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
            fetchLabourers();
          }
        });
      }
    } catch (err) {
      alert('Error verifying worker deletion safety');
    }
  };

  // Open Quick Transaction Modal for a labourer
  const handleOpenTx = (lab) => {
    setTxTargetLab(lab);
    setTxForm({
      type: 'Advance',
      amount: '',
      transactionDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'Cash',
      referenceNumber: '',
      remarks: ''
    });
    setIsTxModalOpen(true);
  };

  const handleTxSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/transactions', {
        ...txForm,
        labourerId: txTargetLab._id
      });
      setIsTxModalOpen(false);
      setTxTargetLab(null);
      fetchLabourers();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to record transaction');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Labourers Directory
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Manage site workforce, default daily wage rates, and monitor real-time balance passbooks.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-500 transition-colors"
        >
          <UserPlus className="h-4 w-4" />
          <span>Register New Labour</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by worker name, ID (e.g. LAB-0001), or address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-4 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <div className="flex flex-1 sm:flex-initial rounded-xl bg-slate-100 p-1">
            {['Active', 'Archived', 'All'].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`flex-1 sm:flex-initial rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${statusFilter === s
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full sm:w-auto rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="name">Sort: Name</option>
            <option value="labourerId">Sort: ID</option>
            <option value="defaultDailyWage">Sort: Wage Rate</option>
            <option value="joiningDate">Sort: Joining Date</option>
          </select>
        </div>
      </div>

      {/* Labourers List (Mobile Cards + Desktop Table) */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Mobile Card View */}
        <div className="divide-y divide-slate-100 md:hidden">
          {loading ? (
            <div className="py-10 text-center text-xs text-slate-400">
              <div className="flex flex-col items-center gap-2">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                <span>Loading labourers roster...</span>
              </div>
            </div>
          ) : labourers.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-slate-400">
              No labourers found matching your filter criteria.
            </div>
          ) : (
            labourers.map((lab) => (
              <div key={lab._id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 font-bold text-indigo-700 text-xs">
                      {lab.name ? lab.name[0].toUpperCase() : 'L'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{lab.name}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                          {lab.labourerId}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-600">
                          ₹{lab.defaultDailyWage}/day
                        </span>
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={lab.status} size="xs" />
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Days</p>
                    <p className="text-xs font-bold text-slate-800">{lab.totalPayableDays}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Earned</p>
                    <p className="text-xs font-bold text-slate-900">{formatINR(lab.totalEarned)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Advances</p>
                    <p className="text-xs font-bold text-amber-600">{formatINR(lab.totalAdvances)}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span
                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold ${lab.closingBalance > 0
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : lab.closingBalance < 0
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-slate-100 text-slate-600'
                      }`}
                  >
                    {lab.closingBalance > 0
                      ? `Payable ${formatINR(lab.closingBalance)}`
                      : lab.closingBalance < 0
                        ? `Advance Due ${formatINR(Math.abs(lab.closingBalance))}`
                        : 'Settled ₹0'}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => navigate(`/ledger/${lab._id}`)}
                      title="View Ledger Passbook"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleOpenTx(lab)}
                      title="Record Advance / Wage Payment"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600"
                    >
                      <Wallet className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleOpenEdit(lab)}
                      title="Edit Worker Profile"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleToggleArchive(lab)}
                      title={lab.status === 'Active' ? 'Archive Worker' : 'Restore Worker'}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-600"
                    >
                      {lab.status === 'Active' ? <Archive className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => handleDeleteCheck(lab)}
                      title="Delete Worker"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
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
                <th className="py-3.5 pl-6 pr-3">Labour</th>
                <th className="px-3 py-3.5">Daily Wage</th>
                <th className="px-3 py-3.5">Days Worked</th>
                <th className="px-3 py-3.5">Gross Wages</th>
                <th className="px-3 py-3.5">Advances Drawn</th>
                <th className="px-3 py-3.5">Net Outstanding</th>
                <th className="px-3 py-3.5">Status</th>
                <th className="py-3.5 pl-3 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                      <span>Loading labourers roster...</span>
                    </div>
                  </td>
                </tr>
              ) : labourers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    No labourers found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                labourers.map((lab) => (
                  <tr key={lab._id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Worker Info */}
                    <td className="py-3.5 pl-6 pr-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 font-bold text-indigo-700 text-xs">
                          {lab.name ? lab.name[0].toUpperCase() : 'L'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{lab.name}</span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                              {lab.labourerId}
                            </span>
                          </div>
                          {lab.address && (
                            <p className="flex items-center gap-1 text-[11px] text-slate-500 truncate max-w-xs mt-0.5">
                              <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                              <span>{lab.address}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Daily Wage Rate */}
                    <td className="px-3 py-3.5 font-semibold text-slate-800">
                      ₹{lab.defaultDailyWage}/day
                    </td>

                    {/* Days Worked */}
                    <td className="px-3 py-3.5 font-medium text-slate-600">
                      {lab.totalPayableDays} Days
                    </td>

                    {/* Gross Wages */}
                    <td className="px-3 py-3.5 font-semibold text-slate-900">
                      {formatINR(lab.totalEarned)}
                    </td>

                    {/* Advances Taken */}
                    <td className="px-3 py-3.5 font-semibold text-amber-600">
                      {formatINR(lab.totalAdvances)}
                    </td>

                    {/* Net Balance */}
                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold ${lab.closingBalance > 0
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : lab.closingBalance < 0
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-slate-600'
                          }`}
                      >
                        {lab.closingBalance > 0
                          ? `Payable ${formatINR(lab.closingBalance)}`
                          : lab.closingBalance < 0
                            ? `Advance Due ${formatINR(Math.abs(lab.closingBalance))}`
                            : 'Settled ₹0'}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-3 py-3.5">
                      <StatusBadge status={lab.status} size="xs" />
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 pl-3 pr-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* View Passbook */}
                        <button
                          onClick={() => navigate(`/ledger/${lab._id}`)}
                          title="View Ledger Passbook"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {/* Quick Advance / Pay */}
                        <button
                          onClick={() => handleOpenTx(lab)}
                          title="Record Advance / Wage Payment"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600 transition-colors"
                        >
                          <Wallet className="h-4 w-4" />
                        </button>

                        {/* Edit */}
                        <button
                          onClick={() => handleOpenEdit(lab)}
                          title="Edit Worker Profile"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>

                        {/* Archive / Restore */}
                        <button
                          onClick={() => handleToggleArchive(lab)}
                          title={lab.status === 'Active' ? 'Archive Worker' : 'Restore Worker'}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-600 transition-colors"
                        >
                          {lab.status === 'Active' ? (
                            <Archive className="h-4 w-4" />
                          ) : (
                            <RotateCcw className="h-4 w-4" />
                          )}
                        </button>

                        {/* Delete */}
                        <button
                          onClick={() => handleDeleteCheck(lab)}
                          title="Delete Worker"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Labourer Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Register New Labourer"
        subtitle="Automatic sequential ID (LAB-xxxx) will be generated"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
              Labourer Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Ramesh Kumar Verma"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
                Default Daily Wage (₹ INR) *
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                placeholder="e.g. 750"
                value={formData.defaultDailyWage}
                onChange={(e) => setFormData({ ...formData, defaultDailyWage: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
                Joining Date *
              </label>
              <input
                type="date"
                required
                value={formData.joiningDate}
                onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
              Address / Camp Location
            </label>
            <input
              type="text"
              placeholder="e.g. Sector 62 Labour Camp, Noida"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
              Skill & Notes / Remarks
            </label>
            <textarea
              rows="2"
              placeholder="e.g. Lead Mason / Mistri (Brickwork specialist)"
              value={formData.remarks}
              onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50"
            >
              {submitting ? 'Registering...' : 'Save & Register Labourer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Labourer Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={`Edit Labourer: ${selectedLabourer?.name}`}
        subtitle={`ID: ${selectedLabourer?.labourerId}`}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
              Labourer Full Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
                Default Daily Wage (₹ INR) *
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={formData.defaultDailyWage}
                onChange={(e) => setFormData({ ...formData, defaultDailyWage: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
                Joining Date *
              </label>
              <input
                type="date"
                required
                value={formData.joiningDate}
                onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
              Address / Camp Location
            </label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wide mb-1">
              Skill & Notes / Remarks
            </label>
            <textarea
              rows="2"
              value={formData.remarks}
              onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Update Labourer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Advance / Payment Modal */}
      <Modal
        isOpen={isTxModalOpen}
        onClose={() => setIsTxModalOpen(false)}
        title={`Record Payment for ${txTargetLab?.name}`}
        subtitle={`Current Balance: ${formatINR(txTargetLab?.closingBalance || 0)}`}
      >
        <form onSubmit={handleTxSubmit} className="space-y-4">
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
                <option value="Advance">Advance (Debit to Worker)</option>
                <option value="Wage Payment">Wage Payment (Debit to Worker)</option>
                <option value="Refund/Credit">Refund / Credit (Credit to Worker)</option>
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
                placeholder="1000.00"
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
              Reference / Receipt #
            </label>
            <input
              type="text"
              placeholder="e.g. UPI-Ref-38291 or Cash Slip"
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
              placeholder="Notes or reason for advance..."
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
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50"
            >
              {submitting ? 'Processing...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDialog.onConfirm}
        title={confirmDialog.title}
        message={confirmDialog.message}
        type={confirmDialog.type}
        confirmText={confirmDialog.confirmText}
      />
    </div>
  );
};

export default LabourersPage;
