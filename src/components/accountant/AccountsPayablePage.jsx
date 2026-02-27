import React, { useState, useEffect } from 'react';
import {
  DollarSign, AlertCircle, CheckCircle, Clock, Search,
  Eye, X, Plus, Edit2, Trash2, Building, Phone, Mail,
  FileText, TrendingDown, AlertTriangle, ChevronDown,
  ChevronUp, Loader, Hash, Calendar, Tag
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import inventoryApiService from '../../services/inventoryApiService';

/* ═══════════════════════════════════════════
   VALIDATION CONSTANTS
═══════════════════════════════════════════ */
const VENDOR_NAME_MAX  = 80;
const INVOICE_NUM_MAX  = 50;
const DESC_MAX         = 200;
const NOTES_MAX        = 300;
const REF_MAX          = 60;
const AMOUNT_MAX       = 999_999_999;
const PAYMENT_METHODS  = [
  { value: 'CASH',          label: 'Cash'          },
  { value: 'MOMO',          label: 'Mobile Money'  },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'CHEQUE',        label: 'Cheque'        },
];
const CATEGORIES = [
  'RAW_MATERIALS','UTILITIES','SERVICES','RENT',
  'TRANSPORT','MAINTENANCE','OFFICE_SUPPLIES','OTHER',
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

const Modal = ({ onClose, children, wide }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center p-4"
    style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(3px)' }}
    onClick={(e) => e.target === e.currentTarget && onClose()}
  >
    <div
      className="bg-white rounded-2xl shadow-2xl flex flex-col w-full"
      style={{ maxHeight: '92vh', maxWidth: wide ? '640px' : '480px' }}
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
    PAID:         'bg-green-100 text-green-700 border-green-200',
    PENDING:      'bg-amber-100 text-amber-700 border-amber-200',
    OVERDUE:      'bg-red-100   text-red-700   border-red-200',
    PARTIAL_PAID: 'bg-blue-100  text-blue-700  border-blue-200',
  };
  return m[status] ?? 'bg-gray-100 text-gray-600 border-gray-200';
};
const statusLabel = (s) => s === 'PARTIAL_PAID' ? 'Partial Paid' : s;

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

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
const fmt = (n) => parseFloat(n || 0).toLocaleString();

/* ═══════════════════════════════════════════
   PAYABLE FORM MODAL  (Create + Edit)
   Defined OUTSIDE parent to avoid focus loss
═══════════════════════════════════════════ */
const PayableFormModal = ({ isEdit, selectedPayable, suppliers, onClose, onSubmit, loading: parentLoading }) => {
  const initForm = () => ({
    useExistingSupplier: isEdit ? !!selectedPayable?.supplierId : false,
    supplierId:     selectedPayable?.supplierId     || '',
    vendorName:     selectedPayable?.vendorName     || '',
    vendorPhone:    selectedPayable?.vendorPhone    || '',
    vendorEmail:    selectedPayable?.vendorEmail    || '',
    invoiceNumber:  selectedPayable?.invoiceNumber  || '',
    invoiceDate:    selectedPayable?.invoiceDate    ? selectedPayable.invoiceDate.split('T')[0] : '',
    dueDate:        selectedPayable?.dueDate        ? selectedPayable.dueDate.split('T')[0]     : '',
    category:       selectedPayable?.category       || '',
    description:    selectedPayable?.description    || '',
    totalAmountDue: selectedPayable?.totalAmountDue || '',
    notes:          selectedPayable?.notes          || '',
  });

  const [form, setForm]       = useState(initForm);
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);

  const amountLocked = isEdit && parseFloat(selectedPayable?.amountPaid) > 0;

  const set = (field, val) => setForm(p => ({ ...p, [field]: val }));

  const validateField = (field, val) => {
    switch (field) {
      case 'vendorName':
        if (!isEdit && !form.useExistingSupplier && !val.trim()) return 'Vendor name is required';
        if (val.length > VENDOR_NAME_MAX) return `Max ${VENDOR_NAME_MAX} characters`;
        return '';
      case 'supplierId':
        if (!isEdit && form.useExistingSupplier && !val) return 'Please select a supplier';
        return '';
      case 'dueDate':
        if (!val) return 'Due date is required';
        return '';
      case 'description':
        if (!val.trim()) return 'Description is required';
        if (val.length > DESC_MAX) return `Max ${DESC_MAX} characters`;
        return '';
      case 'totalAmountDue':
        if (!val) return 'Amount is required';
        const n = parseFloat(val);
        if (isNaN(n) || n <= 0) return 'Amount must be greater than 0';
        if (n > AMOUNT_MAX) return `Max ${AMOUNT_MAX.toLocaleString()} RWF`;
        return '';
      case 'invoiceNumber':
        if (val.length > INVOICE_NUM_MAX) return `Max ${INVOICE_NUM_MAX} characters`;
        return '';
      case 'notes':
        if (val.length > NOTES_MAX) return `Max ${NOTES_MAX} characters`;
        return '';
      default: return '';
    }
  };

  const handleChange = (field, val) => {
    set(field, val);
    setErrors(p => ({ ...p, [field]: validateField(field, val) }));
  };

  const validateAll = () => {
    const e = {};
    if (!isEdit && form.useExistingSupplier) {
      e.supplierId = validateField('supplierId', form.supplierId);
    } else {
      e.vendorName = validateField('vendorName', form.vendorName);
    }
    e.dueDate       = validateField('dueDate', form.dueDate);
    e.description   = validateField('description', form.description);
    if (!amountLocked) e.totalAmountDue = validateField('totalAmountDue', String(form.totalAmountDue));
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateAll();
    if (Object.values(errs).some(Boolean)) { setErrors(errs); return; }
    setLoading(true);
    try {
      await onSubmit(form);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal onClose={onClose} wide>
      {/* Header */}
      <div className={`bg-gradient-to-r ${isEdit ? 'from-blue-600 to-blue-500' : 'from-primary-600 to-primary-500'} rounded-t-2xl px-5 py-4 flex items-start justify-between flex-shrink-0`}>
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-white/20 rounded-lg">
            {isEdit ? <Edit2 className="w-4 h-4 text-white" /> : <Plus className="w-4 h-4 text-white" />}
          </div>
          <div>
            <h2 className="text-base font-bold text-white">{isEdit ? 'Edit Payable' : 'New Accounts Payable'}</h2>
            {isEdit && selectedPayable && (
              <p className="text-xs text-white/70 mt-0.5">{selectedPayable.accountNumber}</p>
            )}
          </div>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg transition-colors ml-4">
          <X className="w-4 h-4 text-white" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0">
        <ModalBody>

          {/* Vendor type toggle (create only) */}
          {!isEdit && (
            <div>
              <SectionLabel>Vendor Type</SectionLabel>
              <div className="flex gap-2">
                {[
                  { label: 'New / Other Vendor', value: false },
                  { label: 'Existing Supplier',  value: true  },
                ].map(opt => (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => { set('useExistingSupplier', opt.value); setErrors({}); }}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                      form.useExistingSupplier === opt.value
                        ? 'bg-primary-600 border-primary-600 text-white shadow-sm'
                        : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-primary-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Vendor fields */}
          {form.useExistingSupplier && !isEdit ? (
            <div>
              <SectionLabel>Select Supplier</SectionLabel>
              <div className="relative">
                <select
                  value={form.supplierId}
                  onChange={(e) => handleChange('supplierId', e.target.value)}
                  className={`${inputCls(!!errors.supplierId)} appearance-none pr-8`}
                >
                  <option value="">— Choose supplier —</option>
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name}{s.phone ? ` (${s.phone})` : ''}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
              </div>
              <FieldError msg={errors.supplierId} />
            </div>
          ) : (
            <div>
              <SectionLabel>Vendor Details</SectionLabel>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="md:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-gray-500">
                      Vendor Name {!isEdit && <span className="text-red-400">*</span>}
                    </label>
                    <CharCount current={form.vendorName.length} max={VENDOR_NAME_MAX} />
                  </div>
                  <input
                    type="text"
                    value={form.vendorName}
                    onChange={(e) => handleChange('vendorName', e.target.value)}
                    className={inputCls(!!errors.vendorName)}
                    placeholder="e.g. ABC Supplies Ltd"
                  />
                  <FieldError msg={errors.vendorName} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Phone</label>
                  <input
                    type="text"
                    value={form.vendorPhone}
                    onChange={(e) => handleChange('vendorPhone', e.target.value)}
                    className={inputCls(false)}
                    placeholder="+250 7xx xxx xxx"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Email</label>
                  <input
                    type="email"
                    value={form.vendorEmail}
                    onChange={(e) => handleChange('vendorEmail', e.target.value)}
                    className={inputCls(false)}
                    placeholder="vendor@example.com"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Invoice & category */}
          <div>
            <SectionLabel>Invoice Details</SectionLabel>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-gray-500">Invoice Number</label>
                  <CharCount current={form.invoiceNumber.length} max={INVOICE_NUM_MAX} />
                </div>
                <input
                  type="text"
                  value={form.invoiceNumber}
                  onChange={(e) => handleChange('invoiceNumber', e.target.value)}
                  className={inputCls(!!errors.invoiceNumber)}
                  placeholder="INV-2025-001"
                />
                <FieldError msg={errors.invoiceNumber} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Category</label>
                <div className="relative">
                  <select
                    value={form.category}
                    onChange={(e) => handleChange('category', e.target.value)}
                    className={`${inputCls(false)} appearance-none pr-8`}
                  >
                    <option value="">— Select category —</option>
                    {CATEGORIES.map(c => (
                      <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Invoice Date</label>
                <input
                  type="date"
                  value={form.invoiceDate}
                  onChange={(e) => handleChange('invoiceDate', e.target.value)}
                  className={inputCls(false)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Due Date <span className="text-red-400">*</span>
                </label>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => handleChange('dueDate', e.target.value)}
                  className={inputCls(!!errors.dueDate)}
                />
                <FieldError msg={errors.dueDate} />
              </div>
            </div>
          </div>

          {/* Amount & description */}
          <div>
            <SectionLabel>Amount & Description</SectionLabel>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Total Amount Due (RWF) <span className="text-red-400">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={form.totalAmountDue}
                  onChange={(e) => handleChange('totalAmountDue', e.target.value)}
                  className={inputCls(!!errors.totalAmountDue)}
                  placeholder="0.00"
                  disabled={amountLocked}
                />
                {amountLocked && (
                  <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Cannot change after payments are recorded
                  </p>
                )}
                <FieldError msg={errors.totalAmountDue} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-gray-500">
                    Description <span className="text-red-400">*</span>
                  </label>
                  <CharCount current={form.description.length} max={DESC_MAX} />
                </div>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  className={inputCls(!!errors.description)}
                  placeholder="e.g. Steel coils delivery – March 2025"
                />
                <FieldError msg={errors.description} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-gray-500">Notes</label>
                  <CharCount current={form.notes.length} max={NOTES_MAX} />
                </div>
                <textarea
                  value={form.notes}
                  onChange={(e) => handleChange('notes', e.target.value)}
                  rows={3}
                  className={`${inputCls(!!errors.notes)} resize-none`}
                  placeholder="Any additional notes..."
                />
                <FieldError msg={errors.notes} />
              </div>
            </div>
          </div>

        </ModalBody>
        <ModalFooter>
          <BtnSecondary onClick={onClose} disabled={loading}>Cancel</BtnSecondary>
          <BtnPrimary
            type="submit"
            loading={loading}
            colorClass={isEdit ? 'bg-blue-600 hover:bg-blue-700' : 'bg-primary-600 hover:bg-primary-700'}
          >
            {isEdit ? <><Edit2 className="w-4 h-4" /> Save Changes</> : <><Plus className="w-4 h-4" /> Create Payable</>}
          </BtnPrimary>
        </ModalFooter>
      </form>
    </Modal>
  );
};

/* ═══════════════════════════════════════════
   PAYMENT MODAL  (standalone)
═══════════════════════════════════════════ */
const PaymentModal = ({ payable, onClose, onSuccess, token }) => {
  const [form, setForm]         = useState({ amountPaid: '', paymentMethod: 'CASH', paymentReference: '', notes: '' });
  const [errors, setErrors]     = useState({});
  const [loading, setLoading]   = useState(false);
  const [apiError, setApiError] = useState('');

  const balanceDue = parseFloat(payable.balanceDue);

  const validateAmount = (val) => {
    if (!val) return 'Payment amount is required';
    const n = parseFloat(val);
    if (isNaN(n) || n <= 0) return 'Amount must be greater than 0';
    if (n > balanceDue) return `Cannot exceed balance (${balanceDue.toLocaleString()} RWF)`;
    return '';
  };

  const handleAmountChange = (e) => {
    let val = e.target.value;
    // Hard-stop at balance due — clamp the value
    if (val !== '' && parseFloat(val) > balanceDue) {
      val = String(balanceDue);
    }
    setForm(p => ({ ...p, amountPaid: val }));
    setErrors(p => ({ ...p, amountPaid: validateAmount(val) }));
  };

  const handleNotesChange = (e) => {
    const val = e.target.value;
    if (val.length > NOTES_MAX) return;
    setForm(p => ({ ...p, notes: val }));
  };

  const handleRefChange = (e) => {
    const val = e.target.value;
    if (val.length > REF_MAX) return;
    setForm(p => ({ ...p, paymentReference: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amtErr = validateAmount(form.amountPaid);
    if (amtErr) { setErrors({ amountPaid: amtErr }); return; }
    setLoading(true);
    setApiError('');
    try {
      await orderApiService.recordPayablePayment(token, payable.id, {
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
      <div className="bg-gradient-to-r from-green-600 to-emerald-500 rounded-t-2xl px-5 py-4 flex items-start justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-white/20 rounded-lg">
            <DollarSign className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Record Payment</h2>
            <p className="text-xs text-white/70 mt-0.5">{payable.accountNumber} · {payable.vendorName}</p>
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

          {/* Payable summary */}
          <div>
            <SectionLabel>Payable Summary</SectionLabel>
            <div className="bg-gray-50 rounded-xl p-3">
              <InfoRow icon={Building} label="Vendor"  value={payable.vendorName} />
              <InfoRow icon={Hash}     label="Account" value={payable.accountNumber} />
              {payable.invoiceNumber && (
                <InfoRow icon={FileText} label="Invoice" value={payable.invoiceNumber} />
              )}
              <InfoRow icon={Calendar} label="Due Date"
                value={
                  <span className={payable.daysOverdue > 0 ? 'text-red-600 font-bold' : ''}>
                    {formatDate(payable.dueDate)}
                    {payable.daysOverdue > 0 && ` · ${payable.daysOverdue}d late`}
                  </span>
                }
              />
            </div>
          </div>

          {/* Balance */}
          <div>
            <SectionLabel>Balance</SectionLabel>
            <div className="bg-gray-50 rounded-xl p-3">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-gray-500">Paid so far</span>
                <span className="font-semibold text-green-600">{fmt(payable.amountPaid)} RWF</span>
              </div>
              <ProgressBar paid={payable.amountPaid} total={payable.totalAmountDue} />
              <div className="flex justify-between text-xs mt-1.5">
                <span className="text-gray-500">Total due</span>
                <span className="font-bold text-gray-700">{fmt(payable.totalAmountDue)} RWF</span>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-200 flex justify-between items-center">
                <span className="text-sm font-semibold text-gray-700">Balance Due</span>
                <span className="text-lg font-bold text-red-600">{balanceDue.toLocaleString()} RWF</span>
              </div>
            </div>
          </div>

          {/* Payment amount */}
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

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-gray-500">Notes</label>
                <CharCount current={form.notes.length} max={NOTES_MAX} />
              </div>
              <textarea
                value={form.notes}
                onChange={handleNotesChange}
                rows={2}
                className={`${inputCls(false)} resize-none`}
                placeholder="Optional notes..."
                disabled={loading}
              />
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
   DETAILS MODAL  (standalone)
═══════════════════════════════════════════ */
const DetailsModal = ({ payable, onClose, onPayClick, onEditClick, onDeleteClick, canWrite, isAdmin }) => {
  const [historyOpen, setHistoryOpen] = useState(true);

  return (
    <Modal onClose={onClose} wide>
      <div className="bg-gradient-to-r from-slate-700 to-slate-600 rounded-t-2xl px-5 py-4 flex items-start justify-between flex-shrink-0">
        <div>
          <h2 className="text-base font-bold text-white">{payable.accountNumber}</h2>
          <p className="text-xs text-white/60 mt-0.5">{payable.vendorName}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusStyle(payable.status)}`}>
            {statusLabel(payable.status)}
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
            { label: 'Total',   val: parseFloat(payable.totalAmountDue), cls: 'bg-gray-50  border-gray-100  text-gray-700'  },
            { label: 'Paid',    val: parseFloat(payable.amountPaid),     cls: 'bg-green-50 border-green-100 text-green-700' },
            { label: 'Balance', val: parseFloat(payable.balanceDue),     cls: 'bg-red-50   border-red-100   text-red-600'   },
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
            <span className="font-semibold text-gray-600">
              {Math.min(100, (parseFloat(payable.amountPaid) / parseFloat(payable.totalAmountDue)) * 100).toFixed(0)}%
            </span>
          </div>
          <ProgressBar paid={payable.amountPaid} total={payable.totalAmountDue} />
        </div>

        {/* Vendor info */}
        <div>
          <SectionLabel>Vendor</SectionLabel>
          <div className="bg-gray-50 rounded-xl p-3">
            <InfoRow icon={Building}  label="Name"    value={payable.vendorName} />
            {payable.supplierName && payable.supplierName !== payable.vendorName && (
              <InfoRow icon={Building} label="Supplier" value={payable.supplierName} />
            )}
            {payable.vendorPhone && <InfoRow icon={Phone} label="Phone" value={payable.vendorPhone} />}
            {payable.vendorEmail && <InfoRow icon={Mail}  label="Email" value={payable.vendorEmail} />}
          </div>
        </div>

        {/* Invoice details */}
        <div>
          <SectionLabel>Invoice</SectionLabel>
          <div className="bg-gray-50 rounded-xl p-3">
            {payable.invoiceNumber && <InfoRow icon={FileText} label="Invoice #" value={payable.invoiceNumber} />}
            {payable.category && (
              <InfoRow icon={Tag} label="Category" value={payable.category.replace(/_/g, ' ')} />
            )}
            {payable.invoiceDate && <InfoRow icon={Calendar} label="Invoice Date" value={formatDate(payable.invoiceDate)} />}
            <InfoRow icon={Calendar} label="Due Date" value={
              <span className={payable.daysOverdue > 0 ? 'text-red-600 font-bold' : ''}>
                {formatDate(payable.dueDate)}
                {payable.daysOverdue > 0 && ` · ${payable.daysOverdue}d late`}
              </span>
            } />
            <InfoRow icon={Hash} label="Created By" value={payable.createdBy || 'N/A'} />
          </div>
        </div>

        {/* Description */}
        <div>
          <SectionLabel>Description</SectionLabel>
          <p className="text-sm text-gray-700 bg-gray-50 rounded-xl p-3">{payable.description}</p>
        </div>

        {/* Payment history */}
        {payable.paymentHistory?.length > 0 && (
          <div>
            <button
              type="button"
              className="flex items-center gap-2 w-full text-left mb-2"
              onClick={() => setHistoryOpen(o => !o)}
            >
              <SectionLabel>Payment History ({payable.paymentHistory.length})</SectionLabel>
              {historyOpen ? <ChevronUp className="w-3.5 h-3.5 text-gray-400 -mt-2" /> : <ChevronDown className="w-3.5 h-3.5 text-gray-400 -mt-2" />}
            </button>
            {historyOpen && (
              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                {payable.paymentHistory.map((p, i) => (
                  <div key={i} className="flex items-center justify-between bg-green-50 border border-green-100 rounded-xl px-3 py-2.5">
                    <div>
                      <p className="text-xs font-bold text-green-800">{fmt(p.amountPaid)} RWF</p>
                      <p className="text-xs text-green-600">
                        {p.paymentMethod.replace(/_/g, ' ')} · {formatDate(p.paymentDate)}
                      </p>
                      {p.paymentReference && <p className="text-xs text-green-500">Ref: {p.paymentReference}</p>}
                      {p.recordedBy && <p className="text-xs text-green-500">by {p.recordedBy}</p>}
                    </div>
                    <span className="text-xs text-gray-400 font-mono">#{p.paymentNumber}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {payable.notes && (
          <div>
            <SectionLabel>Notes</SectionLabel>
            <p className="text-xs text-gray-600 bg-gray-50 rounded-xl p-3 whitespace-pre-wrap">{payable.notes}</p>
          </div>
        )}

      </ModalBody>

      <ModalFooter>
        <BtnSecondary onClick={onClose}>Close</BtnSecondary>
        {canWrite && (
          <button
            type="button"
            onClick={onEditClick}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-50 border border-blue-200 text-blue-700 text-sm font-semibold rounded-xl hover:bg-blue-100 transition-colors"
          >
            <Edit2 className="w-4 h-4" /> Edit
          </button>
        )}
        {payable.status !== 'PAID' && canWrite && (
          <BtnPrimary onClick={onPayClick} colorClass="bg-green-600 hover:bg-green-700">
            <DollarSign className="w-4 h-4" /> Pay
          </BtnPrimary>
        )}
      </ModalFooter>
    </Modal>
  );
};

/* ═══════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════ */
const AccountsPayablePage = () => {
  const { token, user } = useAuth();
  const isAdmin  = user?.role === 'ROLE_ADMIN';
  const canWrite = isAdmin || user?.role === 'ROLE_ACCOUNTANT';

  const [loading, setLoading]   = useState(true);
  const [payables, setPayables] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [summary, setSummary]   = useState(null);
  const [suppliers, setSuppliers] = useState([]);

  const [searchTerm, setSearchTerm]   = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [selected, setSelected]         = useState(null);
  const [showCreate, setShowCreate]     = useState(false);
  const [showEdit, setShowEdit]         = useState(false);
  const [showPayment, setShowPayment]   = useState(false);
  const [showDetails, setShowDetails]   = useState(false);
  const [showDelete, setShowDelete]     = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [toast, setToast] = useState({ msg: '', type: '' });

  useEffect(() => { loadData(); }, []);
  useEffect(() => { applyFilter(); }, [payables, searchTerm, statusFilter]);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: '', type: '' }), 3500);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [all, sum] = await Promise.all([
        orderApiService.getAllAccountsPayable(token),
        orderApiService.getAccountsPayableSummary(token),
      ]);
      setPayables(all);
      setSummary(sum);
      try {
        const sups = await inventoryApiService.getAllSuppliers(token);
        setSuppliers(sups || []);
      } catch (_) {}
    } catch {
      showToast('Failed to load accounts payable data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const applyFilter = () => {
    let r = [...payables];
    if (statusFilter !== 'ALL') r = r.filter(ap => ap.status === statusFilter);
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      r = r.filter(ap =>
        (ap.vendorName || '').toLowerCase().includes(s) ||
        (ap.accountNumber || '').toLowerCase().includes(s) ||
        (ap.invoiceNumber || '').toLowerCase().includes(s) ||
        (ap.description || '').toLowerCase().includes(s)
      );
    }
    setFiltered(r);
  };

  const handleCreate = async (form) => {
    const payload = {
      ...(form.useExistingSupplier ? { supplierId: parseInt(form.supplierId) } : {}),
      vendorName:     form.vendorName     || undefined,
      vendorPhone:    form.vendorPhone    || undefined,
      vendorEmail:    form.vendorEmail    || undefined,
      invoiceNumber:  form.invoiceNumber  || undefined,
      invoiceDate:    form.invoiceDate    ? new Date(form.invoiceDate).toISOString() : undefined,
      dueDate:        new Date(form.dueDate).toISOString(),
      category:       form.category       || undefined,
      description:    form.description,
      totalAmountDue: parseFloat(form.totalAmountDue),
      notes:          form.notes          || undefined,
    };
    await orderApiService.createAccountsPayable(token, payload);
    setShowCreate(false);
    showToast('Accounts payable created successfully!');
    await loadData();
  };

  const handleUpdate = async (form) => {
    const payload = {
      vendorName:    form.vendorName    || undefined,
      vendorPhone:   form.vendorPhone   || undefined,
      vendorEmail:   form.vendorEmail   || undefined,
      invoiceNumber: form.invoiceNumber || undefined,
      invoiceDate:   form.invoiceDate   ? new Date(form.invoiceDate).toISOString() : undefined,
      dueDate:       new Date(form.dueDate).toISOString(),
      category:      form.category      || undefined,
      description:   form.description,
      notes:         form.notes         || undefined,
      ...(parseFloat(selected?.amountPaid) === 0 ? { totalAmountDue: parseFloat(form.totalAmountDue) } : {}),
    };
    await orderApiService.updateAccountsPayable(token, selected.id, payload);
    setShowEdit(false);
    showToast('Payable updated successfully!');
    await loadData();
  };

  const handlePaymentSuccess = async () => {
    setShowPayment(false);
    showToast('Payment recorded successfully!');
    await loadData();
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await orderApiService.deleteAccountsPayable(token, selected.id);
      setShowDelete(false);
      setSelected(null);
      showToast('Payable deleted successfully!');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Failed to delete payable', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  if (loading && payables.length === 0) {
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

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Accounts Payable</h1>
        {canWrite && (
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 font-semibold text-sm shadow-sm hover:shadow-md transition-all"
          >
            <Plus className="w-4 h-4" /> New Payable
          </button>
        )}
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { icon: TrendingDown, label: 'Outstanding', val: `${fmt(summary.totalOutstanding)} RWF`, sub: '', bg: 'bg-red-50', ibg: 'bg-red-100', ic: 'text-red-600' },
            { icon: AlertTriangle, label: 'Overdue',    val: String(summary.overdueCount),             sub: `${fmt(summary.totalOverdueAmount)} RWF`, bg: 'bg-orange-50', ibg: 'bg-orange-100', ic: 'text-orange-600' },
            { icon: Clock,         label: 'Pending',    val: String(summary.pendingCount),             sub: `${summary.partialPaidCount} partial`, bg: 'bg-amber-50', ibg: 'bg-amber-100', ic: 'text-amber-600' },
            { icon: CheckCircle,   label: 'Paid (All)', val: `${fmt(summary.totalPaidAllTime)} RWF`,   sub: '', bg: 'bg-green-50', ibg: 'bg-green-100', ic: 'text-green-600' },
          ].map(({ icon: Icon, label, val, sub, bg, ibg, ic }) => (
            <div key={label} className={`${bg} rounded-xl border border-white p-4 flex items-center gap-3 shadow-sm`}>
              <div className={`p-2.5 ${ibg} rounded-xl flex-shrink-0`}>
                <Icon className={`w-5 h-5 ${ic}`} />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-500 truncate">{label}</p>
                <p className="font-bold text-gray-900 text-sm truncate">{val}</p>
                {sub && <p className="text-xs text-gray-400">{sub}</p>}
              </div>
            </div>
          ))}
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
              placeholder="Search vendor, invoice, description..."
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
              <option value="PARTIAL_PAID">Partial Paid</option>
              <option value="OVERDUE">Overdue</option>
              <option value="PAID">Paid</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-2.5">
          Showing <span className="font-semibold text-gray-600">{filtered.length}</span> of {payables.length} payables
        </p>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-gray-200 p-14 text-center">
          <DollarSign className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No accounts payable found</p>
          {canWrite && (
            <button
              onClick={() => setShowCreate(true)}
              className="mt-4 px-5 py-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700 font-medium text-sm"
            >
              Add First Payable
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filtered.map((ap) => (
            <div key={ap.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md hover:border-gray-300 transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1 min-w-0 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-gray-800 text-sm flex items-center gap-1.5 truncate">
                        <Building className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        {ap.vendorName}
                      </h3>
                      <p className="text-xs text-gray-400 mt-0.5 ml-5.5 truncate">{ap.description}</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border flex-shrink-0 ${statusStyle(ap.status)}`}>
                      {statusLabel(ap.status)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <div><p className="text-gray-400 mb-0.5">Account</p><p className="font-semibold text-gray-700">{ap.accountNumber}</p></div>
                    {ap.invoiceNumber && (
                      <div><p className="text-gray-400 mb-0.5">Invoice</p><p className="font-semibold text-gray-700">{ap.invoiceNumber}</p></div>
                    )}
                    <div>
                      <p className="text-gray-400 mb-0.5">Due</p>
                      <p className={`font-semibold ${ap.daysOverdue > 0 ? 'text-red-600' : 'text-gray-700'}`}>{formatDate(ap.dueDate)}</p>
                      {ap.daysOverdue > 0 && <p className="text-red-400">{ap.daysOverdue}d late</p>}
                    </div>
                    <div>
                      <p className="text-gray-400 mb-0.5">Balance</p>
                      <p className="font-bold text-red-600">{fmt(ap.balanceDue)} RWF</p>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-gray-400 mb-1">
                      <span>Progress</span>
                      <span>{fmt(ap.amountPaid)} / {fmt(ap.totalAmountDue)} RWF</span>
                    </div>
                    <ProgressBar paid={ap.amountPaid} total={ap.totalAmountDue} />
                  </div>
                </div>

                <div className="flex sm:flex-col gap-2 sm:w-24">
                  <button
                    onClick={() => { setSelected(ap); setShowDetails(true); }}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors text-xs font-medium"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                  {ap.status !== 'PAID' && canWrite && (
                    <button
                      onClick={() => { setSelected(ap); setShowPayment(true); }}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors text-xs font-bold shadow-sm"
                    >
                      <DollarSign className="w-3.5 h-3.5" /> Pay
                    </button>
                  )}
                  {canWrite && (
                    <button
                      onClick={() => { setSelected(ap); setShowEdit(true); }}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-50 border border-blue-200 text-blue-700 rounded-xl hover:bg-blue-100 transition-colors text-xs font-medium"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </button>
                  )}
                  {isAdmin && parseFloat(ap.amountPaid) === 0 && (
                    <button
                      onClick={() => { setSelected(ap); setShowDelete(true); }}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 bg-red-50 border border-red-200 text-red-600 rounded-xl hover:bg-red-100 transition-colors text-xs font-medium"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Modals ── */}
      {showCreate && (
        <PayableFormModal
          isEdit={false}
          selectedPayable={null}
          suppliers={suppliers}
          onClose={() => setShowCreate(false)}
          onSubmit={handleCreate}
        />
      )}

      {showEdit && selected && (
        <PayableFormModal
          isEdit={true}
          selectedPayable={selected}
          suppliers={suppliers}
          onClose={() => setShowEdit(false)}
          onSubmit={handleUpdate}
        />
      )}

      {showPayment && selected && (
        <PaymentModal
          payable={selected}
          onClose={() => setShowPayment(false)}
          onSuccess={handlePaymentSuccess}
          token={token}
        />
      )}

      {showDetails && selected && (
        <DetailsModal
          payable={selected}
          onClose={() => setShowDetails(false)}
          canWrite={canWrite}
          isAdmin={isAdmin}
          onPayClick={() => { setShowDetails(false); setShowPayment(true); }}
          onEditClick={() => { setShowDetails(false); setShowEdit(true); }}
          onDeleteClick={() => { setShowDetails(false); setShowDelete(true); }}
        />
      )}

      {/* Delete confirm */}
      {showDelete && selected && (
        <Modal onClose={() => setShowDelete(false)}>
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7 text-red-500" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Delete Payable?</h3>
              <p className="text-sm text-gray-500 mt-1">
                This will permanently delete <strong className="text-gray-700">{selected.accountNumber}</strong>.
                This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-3 pt-2">
              <BtnSecondary onClick={() => setShowDelete(false)} disabled={deleteLoading}>
                Cancel
              </BtnSecondary>
              <BtnPrimary
                onClick={handleDelete}
                loading={deleteLoading}
                colorClass="bg-red-600 hover:bg-red-700"
              >
                <Trash2 className="w-4 h-4" /> Delete
              </BtnPrimary>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AccountsPayablePage;