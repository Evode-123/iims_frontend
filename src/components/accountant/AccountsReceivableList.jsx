import React, { useState, useEffect } from 'react';
import {
  DollarSign, AlertCircle, CheckCircle, Search,
  Eye, X, ChevronDown, Loader, TrendingUp, User, Phone,
  Hash, Calendar, FileText
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';

/* ═══════════════════════════════════════════
   VALIDATION CONSTANTS
═══════════════════════════════════════════ */
const NOTES_MAX = 200;
const REF_MAX   = 60;
const PAYMENT_METHODS = [
  { value: 'CASH',          label: 'Cash'          },
  { value: 'MOMO',          label: 'Mobile Money'  },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'CHEQUE',        label: 'Cheque'        },
];

/* ═══════════════════════════════════════════
   SHARED UI HELPERS
═══════════════════════════════════════════ */
const FieldError = ({ msg }) =>
  msg ? (
    <p className="flex items-center gap-1 text-xs text-red-500 mt-1">
      <span className="w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0 inline-block" />
      {msg}
    </p>
  ) : null;

const CharCount = ({ current, max }) => {
  const at   = current >= max;
  const near = current >= max * 0.85;
  return (
    <span className={`text-xs tabular-nums font-medium ${
      at ? 'text-red-500' : near ? 'text-amber-500' : 'text-gray-300'
    }`}>{current}/{max}</span>
  );
};

const inputCls = (hasError) =>
  `w-full px-3 py-2.5 text-sm border rounded-xl focus:ring-2 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white ${
    hasError
      ? 'border-red-300 focus:ring-red-200 bg-red-50'
      : 'border-gray-200 focus:ring-primary-300'
  }`;

const SectionLabel = ({ children }) => (
  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{children}</p>
);

const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
    <span className="flex items-center gap-1.5 text-xs text-gray-400 font-medium">
      {Icon && <Icon className="w-3.5 h-3.5" />}
      {label}
    </span>
    <span className="text-xs font-semibold text-gray-700 max-w-[55%] text-right">{value ?? '—'}</span>
  </div>
);

const Modal = ({ onClose, children }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center p-4"
    style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(3px)' }}
    onClick={(e) => e.target === e.currentTarget && onClose()}
  >
    <div
      className="bg-white rounded-2xl shadow-2xl flex flex-col w-full"
      style={{ maxHeight: '92vh', maxWidth: '480px' }}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </div>
  </div>
);

const ModalBody = ({ children }) => (
  <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">{children}</div>
);

const ModalFooter = ({ children }) => (
  <div className="flex gap-2 px-5 py-4 border-t border-gray-100 flex-shrink-0">{children}</div>
);

const BtnPrimary = ({ children, type = 'button', onClick, disabled, loading, colorClass = 'bg-primary-600 hover:bg-primary-700' }) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled || loading}
    className={`flex-1 px-4 py-2.5 ${colorClass} text-white text-sm font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm hover:shadow-md active:scale-[0.98]`}
  >
    {loading ? <Loader className="w-4 h-4 animate-spin" /> : children}
  </button>
);

const BtnSecondary = ({ children, onClick, disabled }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50 active:scale-[0.98]"
  >
    {children}
  </button>
);

const statusStyle = (status) => {
  const m = {
    PAID:    'bg-green-100 text-green-700 border-green-200',
    PENDING: 'bg-amber-100 text-amber-700 border-amber-200',
    OVERDUE: 'bg-red-100  text-red-700  border-red-200',
    PARTIAL: 'bg-blue-100 text-blue-700  border-blue-200',
  };
  return m[status] ?? 'bg-gray-100 text-gray-600 border-gray-200';
};

const ProgressBar = ({ paid, total }) => {
  const pct = Math.min(100, (parseFloat(paid) / parseFloat(total)) * 100);
  const color = pct >= 100 ? 'bg-green-500' : pct >= 50 ? 'bg-blue-500' : 'bg-amber-400';
  return (
    <div className="w-full bg-gray-100 rounded-full h-1.5">
      <div className={`h-1.5 rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
};

const MethodDropdown = ({ value, onChange, disabled }) => (
  <div className="relative">
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className="w-full appearance-none pl-3 pr-8 py-2.5 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-300 focus:border-transparent outline-none bg-gray-50 focus:bg-white transition-all"
    >
      {PAYMENT_METHODS.map(({ value: v, label }) => (
        <option key={v} value={v}>{label}</option>
      ))}
    </select>
    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
  </div>
);

/* ═══════════════════════════════════════════
   PAYMENT MODAL  (standalone component — defined outside parent)
═══════════════════════════════════════════ */
const PaymentModal = ({ receivable, onClose, onSuccess, token }) => {
  const [form, setForm]         = useState({ amountPaid: '', paymentMethod: 'CASH', paymentReference: '', notes: '' });
  const [errors, setErrors]     = useState({});
  const [loading, setLoading]   = useState(false);
  const [apiError, setApiError] = useState('');

  const balanceDue = parseFloat(receivable.balanceDue);
  const pct = Math.min(100, (parseFloat(receivable.amountPaid) / parseFloat(receivable.totalAmountDue)) * 100);

  const validateField = (name, val) => {
    if (name === 'amountPaid') {
      if (!val) return 'Payment amount is required';
      const n = parseFloat(val);
      if (isNaN(n) || n <= 0) return 'Amount must be greater than 0';
      if (n > balanceDue) return `Cannot exceed balance (${balanceDue.toLocaleString()} RWF)`;
    }
    if (name === 'notes' && val.length > NOTES_MAX) return `Max ${NOTES_MAX} characters`;
    return '';
  };

  const handleAmountChange = (e) => {
    let val = e.target.value;
    // Hard-stop at balance due — clamp the value
    if (val !== '' && parseFloat(val) > balanceDue) {
      val = String(balanceDue);
    }
    setForm(p => ({ ...p, amountPaid: val }));
    setErrors(p => ({ ...p, amountPaid: validateField('amountPaid', val) }));
  };

  const handleRefChange = (e) => {
    const val = e.target.value;
    if (val.length > REF_MAX) return;
    setForm(p => ({ ...p, paymentReference: val }));
  };

  const handleNotesChange = (e) => {
    const val = e.target.value;
    if (val.length > NOTES_MAX) return;
    setForm(p => ({ ...p, notes: val }));
    setErrors(p => ({ ...p, notes: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amtErr = validateField('amountPaid', form.amountPaid);
    if (amtErr) { setErrors({ amountPaid: amtErr }); return; }
    setLoading(true);
    setApiError('');
    try {
      await orderApiService.recordPayment(token, receivable.id, {
        amountPaid:       parseFloat(form.amountPaid),
        paymentMethod:    form.paymentMethod,
        paymentReference: form.paymentReference || undefined,
        notes:            form.notes || undefined,
      });
      onSuccess();
    } catch (err) {
      setApiError(err.message || 'Failed to record payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <div className="bg-gradient-to-r from-primary-600 to-primary-500 rounded-t-2xl px-5 py-4 flex items-start justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-white/20 rounded-lg">
            <DollarSign className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Record Payment</h2>
            <p className="text-xs text-white/70 mt-0.5">{receivable.accountNumber}</p>
          </div>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg transition-colors ml-4">
          <X className="w-4 h-4 text-white" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0">
        <ModalBody>

          {apiError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-2 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span className="flex-1">{apiError}</span>
              <button type="button" onClick={() => setApiError('')}><X className="w-3.5 h-3.5" /></button>
            </div>
          )}

          {/* Account summary */}
          <div>
            <SectionLabel>Account</SectionLabel>
            <div className="bg-gray-50 rounded-xl p-3">
              <InfoRow icon={User}     label="Customer" value={receivable.customerName} />
              <InfoRow icon={Phone}    label="Phone"    value={receivable.customerPhone} />
              <InfoRow icon={Hash}     label="Account"  value={receivable.accountNumber} />
              <InfoRow icon={Calendar} label="Due Date"
                value={
                  <span className={receivable.daysOverdue > 0 ? 'text-red-600 font-bold' : ''}>
                    {new Date(receivable.dueDate).toLocaleDateString()}
                    {receivable.daysOverdue > 0 && ` · ${receivable.daysOverdue}d late`}
                  </span>
                }
              />
            </div>
          </div>

          {/* Balance breakdown */}
          <div>
            <SectionLabel>Balance</SectionLabel>
            <div className="bg-gray-50 rounded-xl p-3">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-gray-500">Paid so far</span>
                <span className="font-semibold text-green-600">{parseFloat(receivable.amountPaid).toLocaleString()} RWF</span>
              </div>
              <ProgressBar paid={receivable.amountPaid} total={receivable.totalAmountDue} />
              <div className="flex justify-between text-xs mt-1.5">
                <span className="text-gray-500">Total due</span>
                <span className="font-bold text-gray-700">{parseFloat(receivable.totalAmountDue).toLocaleString()} RWF</span>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-200 flex justify-between items-center">
                <span className="text-sm font-semibold text-gray-700">Balance Due</span>
                <span className="text-lg font-bold text-red-600">{balanceDue.toLocaleString()} RWF</span>
              </div>
            </div>
          </div>

          {/* Amount input */}
          <div>
            <SectionLabel>Payment Details</SectionLabel>
            <div className="mb-3">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-gray-500">
                  Amount (RWF) <span className="text-red-400">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => { setForm(p => ({ ...p, amountPaid: String(balanceDue) })); setErrors({}); }}
                  className="text-xs text-primary-600 hover:text-primary-700 font-semibold"
                >
                  Use full amount
                </button>
              </div>
              <input
                type="number" step="0.01" min="0.01" max={balanceDue}
                value={form.amountPaid}
                onChange={handleAmountChange}
                onBlur={() => {
                  if (form.amountPaid && parseFloat(form.amountPaid) > balanceDue) {
                    setForm(p => ({ ...p, amountPaid: String(balanceDue) }));
                    setErrors(p => ({ ...p, amountPaid: '' }));
                  }
                }}
                className={inputCls(!!errors.amountPaid)}
                placeholder="Enter payment amount"
                disabled={loading}
                autoFocus
              />
              {!errors.amountPaid && form.amountPaid && (
                <p className="text-xs text-gray-400 mt-1">
                  Max: <span className="font-semibold text-gray-600">{balanceDue.toLocaleString()} RWF</span>
                </p>
              )}
              <FieldError msg={errors.amountPaid} />
            </div>

            {/* Method dropdown */}
            <div className="mb-3">
              <label className="block text-xs font-semibold text-gray-500 mb-2">
                Payment Method <span className="text-red-400">*</span>
              </label>
              <MethodDropdown
                value={form.paymentMethod}
                onChange={(v) => setForm(p => ({ ...p, paymentMethod: v }))}
                disabled={loading}
              />
            </div>

            {/* Reference */}
            <div className="mb-3">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-gray-500">Reference / Cheque No.</label>
                <CharCount current={form.paymentReference.length} max={REF_MAX} />
              </div>
              <input
                type="text"
                value={form.paymentReference}
                onChange={handleRefChange}
                className={inputCls(false)}
                placeholder="Optional reference number"
                disabled={loading}
              />
            </div>

            {/* Notes */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-gray-500">Notes</label>
                <CharCount current={form.notes.length} max={NOTES_MAX} />
              </div>
              <textarea
                value={form.notes}
                onChange={handleNotesChange}
                rows={2}
                className={`${inputCls(!!errors.notes)} resize-none`}
                placeholder="Optional notes..."
                disabled={loading}
              />
              <FieldError msg={errors.notes} />
            </div>
          </div>

        </ModalBody>
        <ModalFooter>
          <BtnSecondary onClick={onClose} disabled={loading}>Cancel</BtnSecondary>
          <BtnPrimary
            type="submit"
            loading={loading}
            disabled={!!errors.amountPaid || !form.amountPaid}
            colorClass="bg-green-600 hover:bg-green-700"
          >
            <CheckCircle className="w-4 h-4" /> Record Payment
          </BtnPrimary>
        </ModalFooter>
      </form>
    </Modal>
  );
};

/* ═══════════════════════════════════════════
   DETAILS MODAL  (standalone component)
═══════════════════════════════════════════ */
const DetailsModal = ({ receivable, onClose, onPayClick }) => {
  const pct = Math.min(100, (parseFloat(receivable.amountPaid) / parseFloat(receivable.totalAmountDue)) * 100);

  return (
    <Modal onClose={onClose}>
      <div className="bg-gradient-to-r from-slate-700 to-slate-600 rounded-t-2xl px-5 py-4 flex items-start justify-between flex-shrink-0">
        <div>
          <h2 className="text-base font-bold text-white">{receivable.accountNumber}</h2>
          <p className="text-xs text-white/60 mt-0.5">{receivable.orderNumber}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusStyle(receivable.status)}`}>
            {receivable.status}
          </span>
          <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg transition-colors ml-1">
            <X className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>

      <ModalBody>
        {/* Financial overview */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Total',   val: parseFloat(receivable.totalAmountDue), cls: 'bg-gray-50  border-gray-100  text-gray-700'  },
            { label: 'Paid',    val: parseFloat(receivable.amountPaid),     cls: 'bg-green-50 border-green-100 text-green-700' },
            { label: 'Balance', val: parseFloat(receivable.balanceDue),     cls: 'bg-red-50   border-red-100   text-red-600'   },
          ].map(({ label, val, cls }) => (
            <div key={label} className={`border rounded-xl p-3 text-center ${cls}`}>
              <p className="text-xs opacity-70 mb-1">{label}</p>
              <p className="text-sm font-bold">{val.toLocaleString()}</p>
              <p className="text-xs opacity-50">RWF</p>
            </div>
          ))}
        </div>

        {/* Progress */}
        <div>
          <div className="flex justify-between text-xs text-gray-400 mb-1.5">
            <span>Payment progress</span>
            <span className="font-semibold text-gray-600">{pct.toFixed(0)}%</span>
          </div>
          <ProgressBar paid={receivable.amountPaid} total={receivable.totalAmountDue} />
        </div>

        {/* Customer */}
        <div>
          <SectionLabel>Customer</SectionLabel>
          <div className="bg-gray-50 rounded-xl p-3">
            <InfoRow icon={User}     label="Name"    value={receivable.customerName} />
            <InfoRow icon={Phone}    label="Phone"   value={receivable.customerPhone} />
            <InfoRow icon={Hash}     label="Account" value={receivable.accountNumber} />
            <InfoRow icon={FileText} label="Order"   value={receivable.orderNumber} />
          </div>
        </div>

        {/* Timeline */}
        <div>
          <SectionLabel>Timeline</SectionLabel>
          <div className="bg-gray-50 rounded-xl p-3">
            <InfoRow icon={Calendar} label="Due Date" value={
              <span className={receivable.daysOverdue > 0 ? 'text-red-600 font-bold' : ''}>
                {new Date(receivable.dueDate).toLocaleDateString()}
                {receivable.daysOverdue > 0 && ` · ${receivable.daysOverdue}d late`}
              </span>
            } />
            <InfoRow icon={User} label="Created By" value={receivable.createdBy || 'N/A'} />
          </div>
        </div>

        {/* Payment history */}
        {receivable.paymentHistory?.length > 0 && (
          <div>
            <SectionLabel>Payment History ({receivable.paymentHistory.length})</SectionLabel>
            <div className="space-y-1.5 max-h-52 overflow-y-auto">
              {receivable.paymentHistory.map((p, i) => (
                <div key={i} className="flex items-center justify-between bg-green-50 border border-green-100 rounded-xl px-3 py-2.5">
                  <div>
                    <p className="text-xs font-bold text-green-800">{parseFloat(p.amountPaid).toLocaleString()} RWF</p>
                    <p className="text-xs text-green-600">
                      {p.paymentMethod} · {new Date(p.paymentDate).toLocaleDateString()}
                    </p>
                    {p.recordedBy && <p className="text-xs text-green-500">by {p.recordedBy}</p>}
                  </div>
                  <span className="text-xs text-gray-400 font-mono">#{p.paymentNumber}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {receivable.notes && (
          <div>
            <SectionLabel>Notes</SectionLabel>
            <p className="text-xs text-gray-600 bg-gray-50 rounded-xl p-3 whitespace-pre-wrap">{receivable.notes}</p>
          </div>
        )}
      </ModalBody>

      <ModalFooter>
        <BtnSecondary onClick={onClose}>Close</BtnSecondary>
        {receivable.status !== 'PAID' && (
          <BtnPrimary onClick={onPayClick} colorClass="bg-green-600 hover:bg-green-700">
            <DollarSign className="w-4 h-4" /> Record Payment
          </BtnPrimary>
        )}
      </ModalFooter>
    </Modal>
  );
};

/* ═══════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════ */
const AccountsReceivableList = ({ onPaymentRecorded }) => {
  const { token } = useAuth();
  const [loading, setLoading]         = useState(true);
  const [receivables, setReceivables] = useState([]);
  const [filtered, setFiltered]       = useState([]);
  const [searchTerm, setSearchTerm]   = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected]       = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [toast, setToast]             = useState({ msg: '', type: '' });

  useEffect(() => { loadReceivables(); }, []);
  useEffect(() => { applyFilter(); }, [receivables, searchTerm, statusFilter]);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: '', type: '' }), 3500);
  };

  const loadReceivables = async () => {
    try {
      setLoading(true);
      const data = await orderApiService.getAllAccountsReceivable(token);
      setReceivables(data);
    } catch {
      showToast('Failed to load accounts receivable', 'error');
    } finally {
      setLoading(false);
    }
  };

  const applyFilter = () => {
    let r = [...receivables];
    if (statusFilter !== 'ALL') r = r.filter(a => a.status === statusFilter);
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      r = r.filter(a =>
        a.customerName.toLowerCase().includes(s) ||
        a.customerPhone.toLowerCase().includes(s) ||
        a.accountNumber.toLowerCase().includes(s) ||
        a.orderNumber.toLowerCase().includes(s)
      );
    }
    setFiltered(r);
  };

  const handlePaymentSuccess = async () => {
    setShowPayment(false);
    showToast('Payment recorded successfully!');
    await loadReceivables();
    if (onPaymentRecorded) onPaymentRecorded();
  };

  if (loading && receivables.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-10 h-10 text-primary-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* Toast */}
      {toast.msg && (
        <div className={`p-3 rounded-xl flex items-start gap-2 text-sm border ${
          toast.type === 'error'
            ? 'bg-red-50 border-red-200 text-red-700'
            : 'bg-green-50 border-green-200 text-green-800'
        }`}>
          {toast.type === 'error'
            ? <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            : <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-green-600" />}
          <span className="flex-1">{toast.msg}</span>
          <button onClick={() => setToast({ msg: '', type: '' })}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search customer, account, order..."
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-300 focus:border-transparent outline-none bg-gray-50 focus:bg-white"
            />
          </div>
          <div className="relative sm:w-44">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full appearance-none pl-3 pr-8 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-300 focus:border-transparent outline-none bg-gray-50 focus:bg-white"
            >
              <option value="ALL">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="PARTIAL">Partial</option>
              <option value="OVERDUE">Overdue</option>
              <option value="PAID">Paid</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-2.5">
          Showing <span className="font-semibold text-gray-600">{filtered.length}</span> of {receivables.length} accounts
        </p>
      </div>

      {/* Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-gray-200 p-14 text-center">
          <TrendingUp className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No accounts receivable found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filtered.map((ar) => (
            <div key={ar.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md hover:border-gray-300 transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1 min-w-0 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-gray-800 text-sm truncate">{ar.customerName}</h3>
                      <p className="text-xs text-gray-400 mt-0.5">{ar.customerPhone}</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border flex-shrink-0 ${statusStyle(ar.status)}`}>
                      {ar.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <div><p className="text-gray-400 mb-0.5">Account</p><p className="font-semibold text-gray-700">{ar.accountNumber}</p></div>
                    <div><p className="text-gray-400 mb-0.5">Order</p><p className="font-semibold text-gray-700">{ar.orderNumber}</p></div>
                    <div>
                      <p className="text-gray-400 mb-0.5">Due</p>
                      <p className={`font-semibold ${ar.daysOverdue > 0 ? 'text-red-600' : 'text-gray-700'}`}>
                        {new Date(ar.dueDate).toLocaleDateString()}
                      </p>
                      {ar.daysOverdue > 0 && <p className="text-red-400">{ar.daysOverdue}d late</p>}
                    </div>
                    <div>
                      <p className="text-gray-400 mb-0.5">Balance</p>
                      <p className="font-bold text-red-600">{parseFloat(ar.balanceDue).toLocaleString()} RWF</p>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-gray-400 mb-1">
                      <span>Progress</span>
                      <span>{parseFloat(ar.amountPaid).toLocaleString()} / {parseFloat(ar.totalAmountDue).toLocaleString()} RWF</span>
                    </div>
                    <ProgressBar paid={ar.amountPaid} total={ar.totalAmountDue} />
                  </div>
                </div>

                <div className="flex sm:flex-col gap-2 sm:w-24">
                  <button
                    onClick={() => { setSelected(ar); setShowDetails(true); }}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors text-xs font-medium"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                  {ar.status !== 'PAID' && (
                    <button
                      onClick={() => { setSelected(ar); setShowPayment(true); }}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors text-xs font-bold shadow-sm"
                    >
                      <DollarSign className="w-3.5 h-3.5" /> Pay
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showPayment && selected && (
        <PaymentModal
          receivable={selected}
          onClose={() => setShowPayment(false)}
          onSuccess={handlePaymentSuccess}
          token={token}
        />
      )}

      {showDetails && selected && (
        <DetailsModal
          receivable={selected}
          onClose={() => setShowDetails(false)}
          onPayClick={() => { setShowDetails(false); setShowPayment(true); }}
        />
      )}
    </div>
  );
};

export default AccountsReceivableList;