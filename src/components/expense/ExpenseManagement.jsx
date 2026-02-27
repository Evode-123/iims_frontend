import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  DollarSign, Plus, Edit, Trash2, Search, X, Loader,
  TrendingUp, BarChart3, Calendar, ChevronDown,
  Receipt, Building, Zap, Droplets, Users, Truck, ShoppingBag,
  Phone, Shield, Briefcase, Wrench, AlertTriangle, CreditCard,
  PieChart, FileText, RefreshCw, CheckCircle, ChevronUp, User
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const API_BASE_URL = 'http://localhost:8080/api';

/* ═══════════════════════════════════════════
   CATEGORY & PAYMENT CONFIG
═══════════════════════════════════════════ */
const CATEGORY_CONFIG = {
  RAW_MATERIALS:        { label: 'Raw Materials',         icon: <ShoppingBag className="w-4 h-4" />, color: 'bg-blue-100 text-blue-800',     hex: '#3b82f6' },
  PRODUCTION_SUPPLIES:  { label: 'Production Supplies',   icon: <Wrench className="w-4 h-4" />,     color: 'bg-indigo-100 text-indigo-800',  hex: '#6366f1' },
  MACHINERY_MAINTENANCE:{ label: 'Machinery Maintenance', icon: <Wrench className="w-4 h-4" />,     color: 'bg-cyan-100 text-cyan-800',      hex: '#06b6d4' },
  ELECTRICITY:          { label: 'Electricity',           icon: <Zap className="w-4 h-4" />,        color: 'bg-yellow-100 text-yellow-800',  hex: '#eab308' },
  WATER:                { label: 'Water',                 icon: <Droplets className="w-4 h-4" />,   color: 'bg-sky-100 text-sky-800',        hex: '#0ea5e9' },
  SALARIES:             { label: 'Salaries',              icon: <Users className="w-4 h-4" />,      color: 'bg-green-100 text-green-800',    hex: '#22c55e' },
  EMPLOYEE_BENEFITS:    { label: 'Employee Benefits',     icon: <Users className="w-4 h-4" />,      color: 'bg-emerald-100 text-emerald-800',hex: '#10b981' },
  TRAINING:             { label: 'Training',              icon: <Briefcase className="w-4 h-4" />,  color: 'bg-teal-100 text-teal-800',      hex: '#14b8a6' },
  RENT:                 { label: 'Rent',                  icon: <Building className="w-4 h-4" />,   color: 'bg-orange-100 text-orange-800',  hex: '#f97316' },
  FUEL_TRANSPORT:       { label: 'Fuel & Transport',      icon: <Truck className="w-4 h-4" />,      color: 'bg-amber-100 text-amber-800',    hex: '#f59e0b' },
  OFFICE_SUPPLIES:      { label: 'Office Supplies',       icon: <Briefcase className="w-4 h-4" />,  color: 'bg-pink-100 text-pink-800',      hex: '#ec4899' },
  INTERNET_PHONE:       { label: 'Internet & Phone',      icon: <Phone className="w-4 h-4" />,      color: 'bg-purple-100 text-purple-800',  hex: '#a855f7' },
  LEGAL_LICENSES:       { label: 'Legal & Licenses',      icon: <Shield className="w-4 h-4" />,     color: 'bg-slate-100 text-slate-800',    hex: '#64748b' },
  INSURANCE:            { label: 'Insurance',             icon: <Shield className="w-4 h-4" />,     color: 'bg-violet-100 text-violet-800',  hex: '#7c3aed' },
  ACCOUNTING_FEES:      { label: 'Accounting Fees',       icon: <FileText className="w-4 h-4" />,   color: 'bg-rose-100 text-rose-800',      hex: '#f43f5e' },
  MARKETING:            { label: 'Marketing',             icon: <TrendingUp className="w-4 h-4" />, color: 'bg-fuchsia-100 text-fuchsia-800',hex: '#d946ef' },
  EQUIPMENT_PURCHASE:   { label: 'Equipment Purchase',    icon: <ShoppingBag className="w-4 h-4" />,color: 'bg-blue-100 text-blue-700',     hex: '#1d4ed8' },
  EQUIPMENT_REPAIR:     { label: 'Equipment Repair',      icon: <Wrench className="w-4 h-4" />,     color: 'bg-orange-100 text-orange-700',  hex: '#c2410c' },
  BUILDING_MAINTENANCE: { label: 'Building Maintenance',  icon: <Building className="w-4 h-4" />,   color: 'bg-stone-100 text-stone-800',    hex: '#78716c' },
  TAXES:                { label: 'Taxes',                 icon: <Receipt className="w-4 h-4" />,    color: 'bg-red-100 text-red-800',        hex: '#ef4444' },
  BANK_CHARGES:         { label: 'Bank Charges',          icon: <CreditCard className="w-4 h-4" />, color: 'bg-gray-100 text-gray-800',      hex: '#6b7280' },
  MISCELLANEOUS:        { label: 'Miscellaneous',         icon: <FileText className="w-4 h-4" />,   color: 'bg-neutral-100 text-neutral-800',hex: '#737373' },
  EMERGENCY:            { label: 'Emergency',             icon: <AlertTriangle className="w-4 h-4" />,color: 'bg-red-100 text-red-900',     hex: '#991b1b' },
};

const PAYMENT_METHODS = ['CASH', 'BANK_TRANSFER', 'CHEQUE', 'MOBILE_MONEY'];
const PAYMENT_METHOD_LABELS = {
  CASH: 'Cash', BANK_TRANSFER: 'Bank Transfer', CHEQUE: 'Cheque', MOBILE_MONEY: 'Mobile Money',
};

const formatCurrency = (amount) => {
  if (!amount && amount !== 0) return '0 RWF';
  return `${Number(amount).toLocaleString('en-RW')} RWF`;
};
const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

/* ═══════════════════════════════════════════
   API HELPERS
═══════════════════════════════════════════ */
const expenseApi = {
  request: async (endpoint, options = {}, token) => {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options.headers },
    });
    const ct = response.headers.get('content-type');
    const data = ct?.includes('application/json') ? await response.json() : await response.text();
    if (!response.ok) throw new Error(typeof data === 'object' ? data.message : data || `Error ${response.status}`);
    return data;
  },
  getAll:              (token)          => expenseApi.request('/expenses', {}, token),
  getSummary:          (token)          => expenseApi.request('/expenses/summary', {}, token),
  getCategoryBreakdown:(token)          => expenseApi.request('/expenses/category-breakdown', {}, token),
  getMonthlyReport:    (token, y, m)    => expenseApi.request(`/expenses/monthly-report?year=${y}&month=${m}`, {}, token),
  create:              (token, data)    => expenseApi.request('/expenses', { method: 'POST', body: JSON.stringify(data) }, token),
  update:              (token, id, data)=> expenseApi.request(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(data) }, token),
  delete:              (token, id)      => expenseApi.request(`/expenses/${id}`, { method: 'DELETE' }, token),
  getSuppliers:        (token)          => expenseApi.request('/inventory/suppliers', {}, token),
};

/* ═══════════════════════════════════════════
   SHARED SUBCOMPONENTS (unchanged)
═══════════════════════════════════════════ */
const StatCard = ({ title, value, icon, color, subtitle }) => (
  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-start gap-4">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>{icon}</div>
    <div className="min-w-0">
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider truncate">{title}</p>
      <p className="text-xl font-bold text-gray-800 mt-0.5 truncate">{value}</p>
      {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
    </div>
  </div>
);

const CategoryBadge = ({ category }) => {
  const cfg = CATEGORY_CONFIG[category] || { label: category, color: 'bg-gray-100 text-gray-800', icon: <FileText className="w-4 h-4" /> };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.color}`}>
      {cfg.icon}{cfg.label}
    </span>
  );
};

const CategoryBar = ({ label, amount, percentage, color }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-sm">
      <span className="text-gray-700 font-medium truncate max-w-[60%]">{label}</span>
      <div className="text-right flex-shrink-0">
        <span className="font-bold text-gray-800">{formatCurrency(amount)}</span>
        <span className="text-gray-400 ml-2 text-xs">({percentage?.toFixed(1)}%)</span>
      </div>
    </div>
    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(percentage || 0, 100)}%`, backgroundColor: color }} />
    </div>
  </div>
);

/* ═══════════════════════════════════════════
   SUPPLIER PICKER (unchanged)
═══════════════════════════════════════════ */
const SupplierPicker = ({ suppliers, loadingSuppliers, value, onNameChange, onPhoneChange, disabled }) => {
  const [query, setQuery]   = useState(value || '');
  const [open, setOpen]     = useState(false);
  const wrapperRef          = useRef(null);

  useEffect(() => { setQuery(value || ''); }, [value]);

  useEffect(() => {
    const handler = (e) => { if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = suppliers.filter((s) => {
    const q = query.toLowerCase();
    return s.name?.toLowerCase().includes(q) || s.contactPerson?.toLowerCase().includes(q) || s.materialType?.toLowerCase().includes(q);
  });

  const linkedSupplier = suppliers.find((s) => s.name?.toLowerCase() === query.toLowerCase());

  const handleSelect = (supplier) => {
    setQuery(supplier.name);
    setOpen(false);
    onNameChange(supplier.name);
    onPhoneChange(supplier.phone || supplier.contactPhone || '');
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    setOpen(true);
    onNameChange(val);
    if (!suppliers.find((s) => s.name?.toLowerCase() === val.toLowerCase())) onPhoneChange('');
  };

  const handleClear = () => { setQuery(''); onNameChange(''); onPhoneChange(''); setOpen(false); };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
          {loadingSuppliers ? <Loader className="w-4 h-4 text-gray-300 animate-spin" />
            : linkedSupplier ? <Building className="w-4 h-4 text-green-500" />
            : <User className="w-4 h-4 text-gray-400" />}
        </div>
        <input
          type="text"
          value={query}
          onChange={handleInputChange}
          onFocus={() => setOpen(true)}
          placeholder={loadingSuppliers ? 'Loading suppliers...' : 'Search or type a supplier name...'}
          disabled={disabled}
          autoComplete="off"
          className={`w-full pl-9 pr-8 py-2 text-sm border rounded-lg focus:ring-2 focus:border-transparent outline-none transition-colors bg-gray-50 focus:bg-white
            ${linkedSupplier ? 'border-green-300' : 'border-gray-200 focus:ring-blue-400'}
            ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
        />
        {query && !disabled && (
          <button type="button" onClick={handleClear} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 hover:bg-gray-200 rounded-full">
            <X className="w-3.5 h-3.5 text-gray-400" />
          </button>
        )}
      </div>
      {linkedSupplier && (
        <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
          <CheckCircle className="w-3 h-3" /> Linked to inventory · phone auto-filled
        </p>
      )}
      {open && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 bg-gray-50 border-b border-gray-100">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              {filtered.length > 0 ? `${filtered.length} found` : 'No matches'}
            </p>
            {!loadingSuppliers && <span className="text-xs text-gray-400">{suppliers.length} total</span>}
          </div>
          {filtered.length > 0 && (
            <ul className="max-h-44 overflow-y-auto divide-y divide-gray-50">
              {filtered.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => handleSelect(s)}
                    className="w-full text-left px-3 py-2.5 hover:bg-blue-50 transition-colors flex items-start gap-2.5 group">
                    <div className="w-7 h-7 bg-blue-100 group-hover:bg-blue-200 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Building className="w-3.5 h-3.5 text-blue-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-gray-800 truncate">{s.name}</p>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        {(s.phone || s.contactPhone) && (
                          <span className="text-xs text-gray-400 flex items-center gap-0.5">
                            <Phone className="w-2.5 h-2.5" />{s.phone || s.contactPhone}
                          </span>
                        )}
                        {s.materialType && (
                          <span className="text-xs bg-blue-50 text-blue-600 px-1 py-0.5 rounded font-medium">{s.materialType}</span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {query.trim() && !linkedSupplier && (
            <div className={filtered.length > 0 ? 'border-t border-gray-100' : ''}>
              <button type="button" onClick={() => { onNameChange(query.trim()); setOpen(false); }}
                className="w-full text-left px-3 py-2.5 hover:bg-amber-50 transition-colors flex items-center gap-2.5">
                <div className="w-7 h-7 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Plus className="w-3.5 h-3.5 text-amber-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-800">Use &ldquo;{query.trim()}&rdquo;</p>
                  <p className="text-xs text-gray-400">Custom supplier name</p>
                </div>
              </button>
            </div>
          )}
          {loadingSuppliers && (
            <div className="flex items-center justify-center gap-2 py-3 text-xs text-gray-500">
              <Loader className="w-3.5 h-3.5 animate-spin text-blue-500" /> Loading...
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════
   COMPACT MODAL HELPERS  (same as other modals)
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
    <span className={`text-xs tabular-nums font-medium ${at ? 'text-red-500' : near ? 'text-amber-500' : 'text-gray-300'}`}>
      {current}/{max}
    </span>
  );
};

const inputCls = (hasError) =>
  `w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white ${
    hasError ? 'border-red-300 focus:ring-red-300' : 'border-gray-200 focus:ring-blue-400'
  }`;

const SectionLabel = ({ children }) => (
  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{children}</p>
);

const Modal = ({ children }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center p-4"
    style={{ backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)' }}
  >
    <div className="bg-white rounded-2xl shadow-2xl flex flex-col w-full max-w-lg" style={{ maxHeight: '92vh' }}>
      {children}
    </div>
  </div>
);

const ModalHeader = ({ isEdit, onClose }) => (
  <div className="bg-gradient-to-r from-blue-600 to-blue-500 rounded-t-2xl px-5 py-4 flex items-start justify-between flex-shrink-0">
    <div className="flex items-center gap-3">
      <div className="p-1.5 bg-white/20 rounded-lg">
        <Receipt className="w-4 h-4 text-white" />
      </div>
      <div>
        <h2 className="text-base font-bold text-white leading-tight">
          {isEdit ? 'Edit Expense' : 'Record New Expense'}
        </h2>
        <p className="text-xs text-white/75 mt-0.5">
          {isEdit ? 'Update the expense details below' : 'Fill in the details to record an expense'}
        </p>
      </div>
    </div>
    <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg transition-colors ml-4">
      <X className="w-4 h-4 text-white" />
    </button>
  </div>
);

const ModalBody = ({ children }) => (
  <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">{children}</div>
);

const ModalFooter = ({ children }) => (
  <div className="flex gap-2 px-5 py-4 border-t border-gray-100 flex-shrink-0">{children}</div>
);

const BtnPrimary = ({ children, type = 'button', onClick, disabled, loading }) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled || loading}
    className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
  >
    {loading ? <Loader className="w-4 h-4 animate-spin" /> : children}
  </button>
);

const BtnSecondary = ({ children, onClick, disabled }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50"
  >
    {children}
  </button>
);

/* ═══════════════════════════════════════════
   VALIDATION CONSTANTS
═══════════════════════════════════════════ */
const MAX_DESCRIPTION   = 200;
const MAX_NOTES         = 200;
const MAX_REF           = 100;
const MAX_RECEIPT       = 100;
const MAX_SUPPLIER_NAME = 100;
const MAX_SUPPLIER_PHONE= 20;
const MAX_AMOUNT        = 999999999;

/* ═══════════════════════════════════════════
   EXPENSE FORM MODAL  (compact + validated)
═══════════════════════════════════════════ */
const ExpenseFormModal = ({ expense, onClose, onSave, token }) => {
  const isEdit = !!expense;
  const today  = new Date().toISOString().split('T')[0];

  /* ── form state ── */
  const [form, setForm] = useState({
    expenseDate:      expense?.expenseDate      || today,
    category:         expense?.category         || 'RAW_MATERIALS',
    description:      expense?.description      || '',
    amount:           expense?.amount           || '',
    paymentMethod:    expense?.paymentMethod    || 'CASH',
    paymentReference: expense?.paymentReference || '',
    supplierName:     expense?.supplierName     || '',
    supplierPhone:    expense?.supplierPhone     || '',
    receiptNumber:    expense?.receiptNumber    || '',
    notes:            expense?.notes            || '',
  });

  /* ── per-field errors ── */
  const [errors, setErrors]   = useState({});
  const [touched, setTouched] = useState({});

  /* ── suppliers ── */
  const [suppliers,       setSuppliers]       = useState([]);
  const [loadingSuppliers,setLoadingSuppliers] = useState(true);

  /* ── submit state ── */
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    expenseApi.getSuppliers(token)
      .then((data) => setSuppliers(Array.isArray(data) ? data : []))
      .catch(() => setSuppliers([]))
      .finally(() => setLoadingSuppliers(false));
  }, [token]);

  /* ── validators ── */
  const validate = (field, value) => {
    switch (field) {
      case 'expenseDate':
        if (!value) return 'Date is required';
        if (value > today) return 'Date cannot be in the future';
        return '';
      case 'description':
        if (!value.trim())               return 'Description is required';
        if (value.length > MAX_DESCRIPTION) return `Max ${MAX_DESCRIPTION} characters`;
        return '';
      case 'amount': {
        if (!value && value !== 0)       return 'Amount is required';
        const n = parseFloat(value);
        if (isNaN(n) || n <= 0)          return 'Must be greater than 0';
        if (n > MAX_AMOUNT)              return `Max ${MAX_AMOUNT.toLocaleString()} RWF`;
        return '';
      }
      case 'paymentReference':
        if (value.length > MAX_REF)      return `Max ${MAX_REF} characters`;
        return '';
      case 'receiptNumber':
        if (value.length > MAX_RECEIPT)  return `Max ${MAX_RECEIPT} characters`;
        return '';
      case 'supplierName':
        if (value.length > MAX_SUPPLIER_NAME) return `Max ${MAX_SUPPLIER_NAME} characters`;
        return '';
      case 'supplierPhone':
        if (value && !/^[+\d\s\-()]{0,20}$/.test(value)) return 'Invalid phone format';
        if (value.length > MAX_SUPPLIER_PHONE) return `Max ${MAX_SUPPLIER_PHONE} characters`;
        return '';
      case 'notes':
        if (value.length > MAX_NOTES)    return `Max ${MAX_NOTES} characters`;
        return '';
      default:
        return '';
    }
  };

  const setField = (field, value) => {
    // Hard-cap text fields
    if (field === 'description'   && value.length > MAX_DESCRIPTION)    return;
    if (field === 'notes'         && value.length > MAX_NOTES)          return;
    if (field === 'paymentReference' && value.length > MAX_REF)         return;
    if (field === 'receiptNumber' && value.length > MAX_RECEIPT)        return;
    if (field === 'supplierName'  && value.length > MAX_SUPPLIER_NAME)  return;
    if (field === 'supplierPhone' && value.length > MAX_SUPPLIER_PHONE) return;

    setForm(p => ({ ...p, [field]: value }));
    if (touched[field]) setErrors(p => ({ ...p, [field]: validate(field, value) }));
  };

  const blurField = (field) => {
    setTouched(p => ({ ...p, [field]: true }));
    setErrors(p => ({ ...p, [field]: validate(field, form[field]) }));
  };

  /* ── submit ── */
  const handleSubmit = async (e) => {
    e?.preventDefault();
    setApiError('');

    // Touch & validate all required fields
    const requiredFields = ['expenseDate', 'description', 'amount'];
    const optionalFields = ['paymentReference', 'receiptNumber', 'supplierName', 'supplierPhone', 'notes'];
    const allFields = [...requiredFields, ...optionalFields];

    const newErrors = {};
    allFields.forEach(f => { newErrors[f] = validate(f, form[f]); });
    setErrors(newErrors);
    setTouched(Object.fromEntries(allFields.map(f => [f, true])));

    if (Object.values(newErrors).some(Boolean)) return;

    setSaving(true);
    try {
      const payload = { ...form, amount: parseFloat(form.amount) };
      if (isEdit) await expenseApi.update(token, expense.id, payload);
      else        await expenseApi.create(token, payload);
      onSave();
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal>
      <ModalHeader isEdit={isEdit} onClose={onClose} />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0">
        <ModalBody>

          {/* API Error */}
          {apiError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-2 text-xs">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span className="flex-1">{apiError}</span>
              <button type="button" onClick={() => setApiError('')}><X className="w-3.5 h-3.5" /></button>
            </div>
          )}

          {/* ── Basic Details ── */}
          <div>
            <SectionLabel>Basic Details</SectionLabel>
            <div className="grid grid-cols-2 gap-3">

              {/* Date */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Date <span className="text-red-400">*</span>
                </label>
                <input
                  type="date"
                  value={form.expenseDate}
                  max={today}
                  onChange={e => setField('expenseDate', e.target.value)}
                  onBlur={() => blurField('expenseDate')}
                  className={inputCls(!!errors.expenseDate)}
                  disabled={saving}
                />
                <FieldError msg={errors.expenseDate} />
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Category <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <select
                    value={form.category}
                    onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                    className={`${inputCls(false)} appearance-none pr-7`}
                    disabled={saving}
                  >
                    {Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => (
                      <option key={key} value={key}>{cfg.label}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* Amount */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Amount (RWF) <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                  <input
                    type="number"
                    value={form.amount}
                    onChange={e => {
                      const v = e.target.value;
                      if (v !== '' && parseFloat(v) > MAX_AMOUNT) return;
                      setField('amount', v);
                    }}
                    onBlur={() => blurField('amount')}
                    className={`${inputCls(!!errors.amount)} pl-8`}
                    placeholder="0"
                    min="0"
                    step="0.01"
                    disabled={saving}
                  />
                </div>
                <FieldError msg={errors.amount} />
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Payment Method <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <select
                    value={form.paymentMethod}
                    onChange={e => setForm(p => ({ ...p, paymentMethod: e.target.value }))}
                    className={`${inputCls(false)} appearance-none pr-7`}
                    disabled={saving}
                  >
                    {PAYMENT_METHODS.map(m => (
                      <option key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>
          </div>

          {/* ── Description ── */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-gray-500">
                Description <span className="text-red-400">*</span>
              </label>
              <CharCount current={form.description.length} max={MAX_DESCRIPTION} />
            </div>
            <textarea
              value={form.description}
              onChange={e => setField('description', e.target.value)}
              onBlur={() => blurField('description')}
              className={`${inputCls(!!errors.description)} resize-none`}
              rows="2"
              placeholder="Describe the expense..."
              disabled={saving}
            />
            <FieldError msg={errors.description} />
          </div>

          {/* ── References ── */}
          <div>
            <SectionLabel>References</SectionLabel>
            <div className="grid grid-cols-2 gap-3">

              {/* Payment Reference */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-gray-500">Payment Ref.</label>
                  <CharCount current={form.paymentReference.length} max={MAX_REF} />
                </div>
                <input
                  type="text"
                  value={form.paymentReference}
                  onChange={e => setField('paymentReference', e.target.value)}
                  onBlur={() => blurField('paymentReference')}
                  className={inputCls(!!errors.paymentReference)}
                  placeholder="Transaction ID..."
                  disabled={saving}
                />
                <FieldError msg={errors.paymentReference} />
              </div>

              {/* Receipt Number */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-gray-500">Receipt No.</label>
                  <CharCount current={form.receiptNumber.length} max={MAX_RECEIPT} />
                </div>
                <input
                  type="text"
                  value={form.receiptNumber}
                  onChange={e => setField('receiptNumber', e.target.value)}
                  onBlur={() => blurField('receiptNumber')}
                  className={inputCls(!!errors.receiptNumber)}
                  placeholder="Receipt / Invoice..."
                  disabled={saving}
                />
                <FieldError msg={errors.receiptNumber} />
              </div>
            </div>
          </div>

          {/* ── Supplier ── */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <SectionLabel>Supplier Information</SectionLabel>
              <span className="text-xs text-gray-400 -mt-2">— optional</span>
            </div>
            <div className="bg-gray-50 rounded-xl border border-gray-100 p-3 space-y-3">

              {/* Supplier Name */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Supplier Name
                  <span className="ml-2 font-normal text-gray-400">
                    {loadingSuppliers ? '· loading...' : suppliers.length > 0 ? `· ${suppliers.length} in inventory` : '· type any name'}
                  </span>
                </label>
                <SupplierPicker
                  suppliers={suppliers}
                  loadingSuppliers={loadingSuppliers}
                  value={form.supplierName}
                  onNameChange={name => {
                    if (name.length > MAX_SUPPLIER_NAME) return;
                    setForm(p => ({ ...p, supplierName: name }));
                    if (touched.supplierName) setErrors(p => ({ ...p, supplierName: validate('supplierName', name) }));
                  }}
                  onPhoneChange={phone => {
                    setForm(p => ({ ...p, supplierPhone: phone }));
                  }}
                  disabled={saving}
                />
                <FieldError msg={errors.supplierName} />
              </div>

              {/* Supplier Phone */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Supplier Phone
                  {suppliers.find(s => s.name?.toLowerCase() === form.supplierName?.toLowerCase()) && form.supplierPhone && (
                    <span className="ml-2 text-xs text-green-600 font-normal inline-flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> Auto-filled
                    </span>
                  )}
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                  <input
                    type="text"
                    value={form.supplierPhone}
                    onChange={e => setField('supplierPhone', e.target.value)}
                    onBlur={() => blurField('supplierPhone')}
                    className={`${inputCls(!!errors.supplierPhone)} pl-8`}
                    placeholder="+250 7xx xxx xxx"
                    disabled={saving}
                  />
                </div>
                <FieldError msg={errors.supplierPhone} />
              </div>
            </div>
          </div>

          {/* ── Notes ── */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <SectionLabel>Notes</SectionLabel>
              <CharCount current={form.notes.length} max={MAX_NOTES} />
            </div>
            <textarea
              value={form.notes}
              onChange={e => setField('notes', e.target.value)}
              onBlur={() => blurField('notes')}
              className={`${inputCls(!!errors.notes)} resize-none`}
              rows="2"
              placeholder="Additional notes..."
              disabled={saving}
            />
            <FieldError msg={errors.notes} />
          </div>

        </ModalBody>

        <ModalFooter>
          <BtnSecondary onClick={onClose} disabled={saving}>Cancel</BtnSecondary>
          <BtnPrimary type="submit" loading={saving}>
            <CheckCircle className="w-4 h-4" />
            {isEdit ? 'Save Changes' : 'Record Expense'}
          </BtnPrimary>
        </ModalFooter>
      </form>
    </Modal>
  );
};

/* ═══════════════════════════════════════════
   DELETE CONFIRM MODAL (unchanged)
═══════════════════════════════════════════ */
const DeleteModal = ({ expense, onClose, onConfirm, loading }) => (
  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
      <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <Trash2 className="w-7 h-7 text-red-600" />
      </div>
      <h3 className="text-xl font-bold text-gray-800 text-center">Delete Expense</h3>
      <p className="text-gray-600 text-center mt-2 text-sm">
        Are you sure you want to delete <span className="font-semibold text-gray-800">{expense?.expenseNumber}</span>?
        This action cannot be undone.
      </p>
      {loading && (
        <div className="mt-4 flex items-center justify-center gap-2 text-red-600 text-sm">
          <Loader className="w-4 h-4 animate-spin" /> Deleting...
        </div>
      )}
      <div className="flex gap-3 mt-6">
        <button onClick={onClose} disabled={loading} className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium disabled:opacity-50">
          Cancel
        </button>
        <button onClick={onConfirm} disabled={loading} className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-2">
          {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          Delete
        </button>
      </div>
    </div>
  </div>
);

/* ═══════════════════════════════════════════
   MONTHLY REPORT MODAL (unchanged)
═══════════════════════════════════════════ */
const MonthlyReportModal = ({ token, onClose }) => {
  const now = new Date();
  const [year,   setYear]   = useState(now.getFullYear());
  const [month,  setMonth]  = useState(now.getMonth() + 1);
  const [report, setReport] = useState(null);
  const [loading,setLoading]= useState(false);
  const [error,  setError]  = useState('');
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  const fetchReport = useCallback(async () => {
    setLoading(true); setError('');
    try { const data = await expenseApi.getMonthlyReport(token, year, month); setReport(data); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, [token, year, month]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">Monthly Expense Report</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        <div className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <select value={month} onChange={e => setMonth(Number(e.target.value))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none">
              {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
            <select value={year} onChange={e => setYear(Number(e.target.value))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none">
              {[now.getFullYear() - 2, now.getFullYear() - 1, now.getFullYear()].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <button onClick={fetchReport} className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm flex items-center gap-1.5">
              <RefreshCw className="w-4 h-4" />Load
            </button>
          </div>
          {loading && <div className="flex justify-center py-10"><Loader className="w-8 h-8 animate-spin text-blue-600" /></div>}
          {error   && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
          {report && !loading && (
            <div className="space-y-5">
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-blue-700 font-medium">Total — {MONTHS[report.month - 1]} {report.year}</p>
                  <p className="text-2xl font-bold text-blue-900">{formatCurrency(report.totalExpenses)}</p>
                </div>
              </div>
              {report.categoryBreakdown?.length > 0
                ? (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Category Breakdown</h3>
                    {report.categoryBreakdown.map((item) => {
                      const cfg = CATEGORY_CONFIG[item.category] || { label: item.category, hex: '#6b7280' };
                      return <CategoryBar key={item.category} label={cfg.label} amount={item.amount} percentage={item.percentage} color={cfg.hex} />;
                    })}
                  </div>
                )
                : <p className="text-center text-gray-500 py-6 text-sm">No expenses recorded for this month.</p>
              }
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════
   MAIN COMPONENT (unchanged)
═══════════════════════════════════════════ */
const ExpenseManagement = () => {
  const { token } = useAuth();

  const [expenses,          setExpenses]          = useState([]);
  const [filteredExpenses,  setFilteredExpenses]  = useState([]);
  const [summary,           setSummary]           = useState(null);
  const [categoryBreakdown, setCategoryBreakdown] = useState([]);
  const [loading,           setLoading]           = useState(true);
  const [error,             setError]             = useState('');
  const [success,           setSuccess]           = useState('');

  const [activeTab,         setActiveTab]         = useState('expenses');
  const [showCreateModal,   setShowCreateModal]   = useState(false);
  const [editExpense,       setEditExpense]       = useState(null);
  const [deleteExpense,     setDeleteExpense]     = useState(null);
  const [showMonthlyReport, setShowMonthlyReport] = useState(false);
  const [deleting,          setDeleting]          = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);

  const [searchTerm,      setSearchTerm]      = useState('');
  const [filterCategory,  setFilterCategory]  = useState('ALL');
  const [filterPayment,   setFilterPayment]   = useState('ALL');
  const [dateFrom,        setDateFrom]        = useState('');
  const [dateTo,          setDateTo]          = useState('');

  const loadData = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [expData, sumData, catData] = await Promise.all([
        expenseApi.getAll(token),
        expenseApi.getSummary(token),
        expenseApi.getCategoryBreakdown(token),
      ]);
      setExpenses(expData);
      setFilteredExpenses(expData);
      setSummary(sumData);
      setCategoryBreakdown(catData);
    } catch (err) {
      setError('Failed to load expenses: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    let result = [...expenses];
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      result = result.filter(e =>
        e.expenseNumber?.toLowerCase().includes(q) ||
        e.description?.toLowerCase().includes(q) ||
        e.supplierName?.toLowerCase().includes(q) ||
        e.receiptNumber?.toLowerCase().includes(q)
      );
    }
    if (filterCategory !== 'ALL') result = result.filter(e => e.category === filterCategory);
    if (filterPayment  !== 'ALL') result = result.filter(e => e.paymentMethod === filterPayment);
    if (dateFrom) result = result.filter(e => e.expenseDate >= dateFrom);
    if (dateTo)   result = result.filter(e => e.expenseDate <= dateTo);
    setFilteredExpenses(result);
  }, [expenses, searchTerm, filterCategory, filterPayment, dateFrom, dateTo]);

  const handleSaved = async () => {
    const msg = editExpense ? 'Expense updated successfully!' : 'Expense recorded successfully!';
    setShowCreateModal(false);
    setEditExpense(null);
    await loadData();
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 4000);
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await expenseApi.delete(token, deleteExpense.id);
      setDeleteExpense(null);
      await loadData();
      setSuccess('Expense deleted successfully!');
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => { setSearchTerm(''); setFilterCategory('ALL'); setFilterPayment('ALL'); setDateFrom(''); setDateTo(''); };
  const hasActiveFilters = searchTerm || filterCategory !== 'ALL' || filterPayment !== 'ALL' || dateFrom || dateTo;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader className="w-10 h-10 text-blue-600 animate-spin mx-auto" />
          <p className="mt-4 text-gray-600 text-sm">Loading expenses...</p>
        </div>
      </div>
    );
  }

  const topCategories    = [...categoryBreakdown].sort((a, b) => b.amount - a.amount);
  const displayedCategories = showAllCategories ? topCategories : topCategories.slice(0, 6);

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Expense Management</h1>
          <p className="text-sm text-gray-500 mt-1">Track and manage all business expenses</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowMonthlyReport(true)}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 bg-white rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium">
            <BarChart3 className="w-4 h-4" /> Monthly Report
          </button>
          <button onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
            <Plus className="w-4 h-4" /> Record Expense
          </button>
        </div>
      </div>

      {/* Alerts */}
      {success && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-center justify-between gap-2 text-sm">
          <span className="flex items-center gap-2"><CheckCircle className="w-4 h-4" />{success}</span>
          <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center justify-between gap-2 text-sm">
          <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4" />{error}</span>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Expenses"  value={formatCurrency(summary.totalExpenses)}  icon={<DollarSign className="w-6 h-6 text-white" />} color="bg-blue-600" />
          <StatCard title="This Month"      value={formatCurrency(summary.totalThisMonth)} icon={<Calendar className="w-6 h-6 text-white" />}   color="bg-emerald-600" />
          <StatCard title="This Year"       value={formatCurrency(summary.totalThisYear)}  icon={<TrendingUp className="w-6 h-6 text-white" />}  color="bg-violet-600" />
          <StatCard title="Total Records"   value={expenses.length}                        icon={<Receipt className="w-6 h-6 text-white" />}     color="bg-orange-500" subtitle={`${filteredExpenses.length} shown`} />
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {['expenses', 'analytics'].map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize ${activeTab === tab ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            {tab === 'expenses' ? 'Expense List' : 'Analytics'}
          </button>
        ))}
      </div>

      {/* ── EXPENSES TAB ── */}
      {activeTab === 'expenses' && (
        <>
          {/* Filters */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input type="text" placeholder="Search description, number, supplier..."
                  value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="ALL">All Categories</option>
                {Object.entries(CATEGORY_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
              <select value={filterPayment} onChange={e => setFilterPayment(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                <option value="ALL">All Payment Methods</option>
                {PAYMENT_METHODS.map(m => <option key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-400 flex-shrink-0" />
                <label className="text-xs text-gray-500 whitespace-nowrap">From</label>
                <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-400 flex-shrink-0" />
                <label className="text-xs text-gray-500 whitespace-nowrap">To</label>
                <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
            </div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
              <p className="text-xs text-gray-500">
                Showing <span className="font-semibold text-gray-700">{filteredExpenses.length}</span> of{' '}
                <span className="font-semibold text-gray-700">{expenses.length}</span> expenses
              </p>
              {hasActiveFilters && (
                <button onClick={clearFilters} className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                  <X className="w-3 h-3" /> Clear filters
                </button>
              )}
            </div>
          </div>

          {/* Table — Desktop */}
          <div className="hidden md:block bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {['Date','Category','Description','Supplier','Amount','Payment','Recorded By','Actions'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredExpenses.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-4 py-12 text-center text-gray-500">
                        <Receipt className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <p className="font-medium">No expenses found</p>
                        <p className="text-xs mt-1">Try adjusting your filters or record a new expense.</p>
                      </td>
                    </tr>
                  ) : filteredExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{formatDate(exp.expenseDate)}</td>
                      <td className="px-4 py-3"><CategoryBadge category={exp.category} /></td>
                      <td className="px-4 py-3 text-gray-700 max-w-[200px] truncate" title={exp.description}>{exp.description}</td>
                      <td className="px-4 py-3">
                        {exp.supplierName ? (
                          <div>
                            <p className="text-sm text-gray-800 font-medium leading-tight">{exp.supplierName}</p>
                            {exp.supplierPhone && (
                              <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                                <Phone className="w-3 h-3" />{exp.supplierPhone}
                              </p>
                            )}
                          </div>
                        ) : <span className="text-gray-300 text-xs">—</span>}
                      </td>
                      <td className="px-4 py-3 font-bold text-gray-800 whitespace-nowrap">{formatCurrency(exp.amount)}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium whitespace-nowrap">
                          {PAYMENT_METHOD_LABELS[exp.paymentMethod] || exp.paymentMethod}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-xs whitespace-nowrap">{exp.recordedBy || '-'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => setEditExpense(exp)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Edit">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button onClick={() => setDeleteExpense(exp)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cards — Mobile */}
          <div className="md:hidden space-y-3">
            {filteredExpenses.length === 0
              ? <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-500 text-sm">No expenses found</div>
              : filteredExpenses.map((exp) => (
                <div key={exp.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <p className="font-mono text-xs font-bold text-blue-700">{exp.expenseNumber}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{formatDate(exp.expenseDate)}</p>
                    </div>
                    <p className="text-lg font-bold text-gray-800">{formatCurrency(exp.amount)}</p>
                  </div>
                  <CategoryBadge category={exp.category} />
                  <p className="text-sm text-gray-700 mt-2 line-clamp-2">{exp.description}</p>
                  {exp.supplierName && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-500">
                      <Building className="w-3 h-3 flex-shrink-0" />
                      <span className="font-medium">{exp.supplierName}</span>
                      {exp.supplierPhone && <span>· {exp.supplierPhone}</span>}
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-gray-100">
                    <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">
                      {PAYMENT_METHOD_LABELS[exp.paymentMethod] || exp.paymentMethod}
                    </span>
                    <div className="flex gap-2">
                      <button onClick={() => setEditExpense(exp)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit className="w-4 h-4" /></button>
                      <button onClick={() => setDeleteExpense(exp)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                </div>
              ))
            }
          </div>
        </>
      )}

      {/* ── ANALYTICS TAB ── */}
      {activeTab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-gray-800">Expense by Category</h3>
                <p className="text-xs text-gray-500 mt-0.5">All-time breakdown</p>
              </div>
              <PieChart className="w-5 h-5 text-gray-400" />
            </div>
            {categoryBreakdown.length === 0
              ? <p className="text-center text-gray-500 py-10 text-sm">No data available.</p>
              : (
                <div className="space-y-3">
                  {displayedCategories.map((item) => {
                    const cfg = CATEGORY_CONFIG[item.category] || { label: item.category, hex: '#6b7280' };
                    return <CategoryBar key={item.category} label={cfg.label} amount={item.amount} percentage={item.percentage} color={cfg.hex} />;
                  })}
                  {categoryBreakdown.length > 6 && (
                    <button onClick={() => setShowAllCategories(!showAllCategories)}
                      className="w-full text-center text-sm text-blue-600 hover:underline flex items-center justify-center gap-1 mt-2">
                      {showAllCategories
                        ? <><ChevronUp className="w-4 h-4" />Show Less</>
                        : <><ChevronDown className="w-4 h-4" />Show All {categoryBreakdown.length} Categories</>}
                    </button>
                  )}
                </div>
              )
            }
          </div>
          <div className="space-y-4">
            {summary && (
              <>
                {[
                  { title: 'Production Costs',   items: [{ key: 'rawMaterials', label: 'Raw Materials' }, { key: 'productionSupplies', label: 'Prod. Supplies' }, { key: 'machineryMaintenance', label: 'Machinery Maint.' }, { key: 'electricity', label: 'Electricity' }, { key: 'water', label: 'Water' }] },
                  { title: 'People & Operations',items: [{ key: 'salaries', label: 'Salaries' }, { key: 'employeeBenefits', label: 'Benefits' }, { key: 'training', label: 'Training' }, { key: 'rent', label: 'Rent' }, { key: 'fuelTransport', label: 'Fuel & Transport' }] },
                  { title: 'Admin & Other',      items: [{ key: 'insurance', label: 'Insurance' }, { key: 'taxes', label: 'Taxes' }, { key: 'bankCharges', label: 'Bank Charges' }, { key: 'marketing', label: 'Marketing' }, { key: 'miscellaneous', label: 'Miscellaneous' }] },
                ].map(({ title, items }) => (
                  <div key={title} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                    <h3 className="font-bold text-gray-800 mb-3 text-sm">{title}</h3>
                    <div className="space-y-2">
                      {items.map(({ key, label }) => (
                        <div key={key} className="flex items-center justify-between text-sm">
                          <span className="text-gray-600">{label}</span>
                          <span className="font-semibold text-gray-800">{formatCurrency(summary[key])}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}

      {/* ── MODALS ── */}
      {(showCreateModal || editExpense) && (
        <ExpenseFormModal
          expense={editExpense}
          token={token}
          onClose={() => { setShowCreateModal(false); setEditExpense(null); }}
          onSave={handleSaved}
        />
      )}
      {deleteExpense && (
        <DeleteModal expense={deleteExpense} onClose={() => setDeleteExpense(null)} onConfirm={handleDelete} loading={deleting} />
      )}
      {showMonthlyReport && (
        <MonthlyReportModal token={token} onClose={() => setShowMonthlyReport(false)} />
      )}
    </div>
  );
};

export default ExpenseManagement;