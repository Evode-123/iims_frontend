import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, Plus, Search, X, Loader, Phone, Mail, 
  ChevronDown, User, Building2, CheckCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';

/* ══════════════════════════════════════════════
   VALIDATION RULES
══════════════════════════════════════════════ */
const RULES = {
  name:          { max: 20,  required: true  },
  phoneNumber:   { max: 10,  required: true  },
  email:         { max: 100, required: false },
  nationalId:    { max: 16,  required: false },
  passportNumber:{ max: 20,  required: false },
  companyName:   { max: 50,  required: false },
  address:       { max: 80,  required: false },
  notes:         { max: 150, required: false },
};

const validateField = (field, value, customerType) => {
  const rule = RULES[field];
  if (!rule) return '';
  const v = (value || '').trim();

  switch (field) {
    case 'name': {
      if (!v) return 'Full name is required';
      if (v.length < 2) return 'Name must be at least 2 characters';
      if (v.length > rule.max) return `Name cannot exceed ${rule.max} characters`;
      if (!/^[a-zA-ZÀ-ÿ\s'-]+$/.test(v))
        return 'Name can only contain letters, spaces, hyphens or apostrophes';
      break;
    }
    case 'phoneNumber': {
      if (!v) return 'Phone number is required';
      const digits = v.replace(/\s/g, '');
      if (!/^\d+$/.test(digits)) return 'Phone number must contain digits only';
      if (!digits.startsWith('07')) return 'Phone number must start with 07';
      if (digits.length !== 10)
        return `Must be exactly 10 digits (currently ${digits.length})`;
      break;
    }
    case 'email': {
      if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
        return 'Please enter a valid email address';
      if (v.length > rule.max) return `Email cannot exceed ${rule.max} characters`;
      break;
    }
    case 'nationalId': {
      if (v && !/^\d+$/.test(v)) return 'National ID must contain digits only';
      if (v && v.length !== 16) return `Must be exactly 16 digits (currently ${v.length})`;
      break;
    }
    case 'passportNumber': {
      if (v && !/^[A-Z0-9]+$/i.test(v)) return 'Passport number must be alphanumeric';
      if (v.length > rule.max) return `Cannot exceed ${rule.max} characters`;
      break;
    }
    case 'companyName': {
      if (customerType === 'BUSINESS' && !v)
        return 'Company name is required for business customers';
      if (v.length > rule.max) return `Cannot exceed ${rule.max} characters`;
      break;
    }
    case 'address': {
      if (v.length > rule.max) return `Cannot exceed ${rule.max} characters`;
      break;
    }
    case 'notes': {
      if (v.length > rule.max) return `Cannot exceed ${rule.max} characters`;
      break;
    }
    default: break;
  }
  return '';
};

const validateAll = (formData) => {
  const errs = {};
  Object.keys(RULES).forEach(field => {
    const msg = validateField(field, formData[field], formData.customerType);
    if (msg) errs[field] = msg;
  });
  return errs;
};

/* ── UI helpers ── */
const FieldError = ({ msg }) =>
  msg ? (
    <p className="flex items-center gap-1 text-xs text-red-500 mt-1">
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0" />
      {msg}
    </p>
  ) : null;

const CharCounter = ({ value, max }) => {
  const len = (value || '').length;
  const near = len >= max * 0.85;
  const over  = len > max;
  return (
    <span className={`text-xs tabular-nums ${
      over ? 'text-red-500 font-semibold' : near ? 'text-amber-500' : 'text-gray-300'
    }`}>
      {len}/{max}
    </span>
  );
};

/* ══════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════ */
const CustomerSelector = ({ onCustomerSelect, selectedCustomer = null }) => {
  const { token } = useAuth();
  const [customers, setCustomers]                 = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [loading, setLoading]                     = useState(false);
  const [error, setError]                         = useState('');
  const [success, setSuccess]                     = useState('');
  const [isDropdownOpen, setIsDropdownOpen]       = useState(false);
  const [searchTerm, setSearchTerm]               = useState('');
  const [showCreateModal, setShowCreateModal]     = useState(false);
  const [processing, setProcessing]               = useState(false);
  const [fieldErrors, setFieldErrors]             = useState({});
  const [touched, setTouched]                     = useState({});

  const dropdownRef = useRef(null);

  const emptyForm = {
    name: '', phoneNumber: '', email: '', nationalId: '',
    passportNumber: '', address: '', companyName: '',
    customerType: 'INDIVIDUAL', notes: ''
  };
  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => { fetchCustomers(); }, []);

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target))
        setIsDropdownOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!searchTerm.trim()) { setFilteredCustomers(customers); return; }
    const t = searchTerm.toLowerCase();
    setFilteredCustomers(customers.filter(c =>
      c.name?.toLowerCase().includes(t) ||
      c.phoneNumber?.toLowerCase().includes(t) ||
      c.email?.toLowerCase().includes(t) ||
      c.nationalId?.toLowerCase().includes(t) ||
      c.passportNumber?.toLowerCase().includes(t) ||
      c.companyName?.toLowerCase().includes(t)
    ));
  }, [searchTerm, customers]);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const data = await orderApiService.getAllCustomers(token);
      setCustomers(data); setFilteredCustomers(data);
    } catch (err) { setError('Failed to fetch customers: ' + err.message); }
    finally { setLoading(false); }
  };

  /* ── Live validation on change ── */
  const handleChange = (field, rawValue) => {
    // Auto-strip: phone → digits only, nationalId → digits only
    let value = rawValue;
    if (field === 'phoneNumber')  value = rawValue.replace(/\D/g, '').slice(0, 10);
    if (field === 'nationalId')   value = rawValue.replace(/\D/g, '').slice(0, 16);
    if (field === 'passportNumber') value = rawValue.toUpperCase();

    const updated = { ...formData, [field]: value };
    setFormData(updated);

    if (touched[field]) {
      setFieldErrors(prev => ({
        ...prev,
        [field]: validateField(field, value, updated.customerType)
      }));
    }
  };

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    setFieldErrors(prev => ({
      ...prev,
      [field]: validateField(field, formData[field], formData.customerType)
    }));
  };

  const handleSelectCustomer = async (customer) => {
    setIsDropdownOpen(false); setSearchTerm('');
    try {
      const result = await orderApiService.searchCustomer(token, customer.phoneNumber);
      onCustomerSelect(customer, result.debtSummary);
    } catch { onCustomerSelect(customer, null); }
  };

  // Convert empty strings to null so the backend stores NULL instead of ""
  // This prevents unique-constraint violations on optional fields like
  // passport_number, national_id, email, etc.
  const nullifyEmpty = (data) =>
    Object.fromEntries(
      Object.entries(data).map(([k, v]) => [
        k,
        typeof v === 'string' && v.trim() === '' ? null : v
      ])
    );

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    // Mark every field as touched so all errors surface
    const allTouched = Object.keys(RULES).reduce((acc, k) => ({ ...acc, [k]: true }), {});
    setTouched(allTouched);

    const errs = validateAll(formData);
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setError(''); setSuccess(''); setProcessing(true);
    try {
      const payload = nullifyEmpty(formData);
      const customer = await orderApiService.createCustomer(token, payload);
      setSuccess('Customer created successfully!');
      setShowCreateModal(false);
      resetForm();
      await fetchCustomers();
      handleSelectCustomer(customer);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) { setError(err.message); }
    finally { setProcessing(false); }
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setFieldErrors({});
    setTouched({});
    setError('');
  };

  const closeModal = () => { setShowCreateModal(false); resetForm(); };

  /* ── Dynamic input class (normal / error / success) ── */
  const inputCls = (field) =>
    `w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white ${
      touched[field] && fieldErrors[field]
        ? 'border-red-300 focus:ring-red-300'
        : touched[field] && !fieldErrors[field] && formData[field]
          ? 'border-green-300 focus:ring-green-400'
          : 'border-gray-200 focus:ring-green-500'
    }`;

  const labelCls = 'block text-xs font-semibold text-gray-500 uppercase tracking-wide';
  const isFormValid = Object.keys(validateAll(formData)).length === 0;

  return (
    <div className="space-y-4">

      {/* Global messages (outside modal) */}
      {success && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-center justify-between text-sm">
          <span className="flex items-center gap-2"><CheckCircle className="w-4 h-4" />{success}</span>
          <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
        </div>
      )}
      {error && !showCreateModal && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center justify-between text-sm">
          <span>{error}</span>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* ── Customer dropdown selector ── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-green-600" />
          Select Customer
        </h3>

        <div className="flex gap-2">
          <div className="relative flex-1" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none flex items-center justify-between hover:border-green-400 transition-colors bg-white"
            >
              {selectedCustomer ? (
                <div className="flex items-center gap-2">
                  <User className="w-5 h-5 text-green-600" />
                  <div className="text-left">
                    <p className="font-medium text-gray-800">{selectedCustomer.name}</p>
                    <p className="text-sm text-gray-500">{selectedCustomer.phoneNumber}</p>
                  </div>
                </div>
              ) : (
                <span className="text-gray-400 text-sm">Click to select a customer...</span>
              )}
              <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isDropdownOpen && (
              <div className="absolute z-50 w-full mt-2 bg-white border-2 border-gray-200 rounded-xl shadow-xl max-h-96 overflow-hidden">
                <div className="p-3 border-b border-gray-100 sticky top-0 bg-white">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="text"
                      placeholder="Search by name, phone, email, ID..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-sm"
                      autoFocus
                    />
                  </div>
                </div>
                <div className="overflow-y-auto max-h-64">
                  {loading ? (
                    <div className="p-8 text-center"><Loader className="w-6 h-6 text-green-600 animate-spin mx-auto" /></div>
                  ) : filteredCustomers.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">
                      <Users className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm">No customers found</p>
                    </div>
                  ) : filteredCustomers.map((customer) => (
                    <button
                      key={customer.id}
                      type="button"
                      onClick={() => handleSelectCustomer(customer)}
                      className="w-full px-4 py-3 hover:bg-green-50 transition-colors text-left border-b border-gray-50 last:border-b-0"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                          {customer.customerType === 'BUSINESS'
                            ? <Building2 className="w-4 h-4 text-green-600" />
                            : <User className="w-4 h-4 text-green-600" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-800 text-sm truncate">{customer.name}</p>
                          <div className="flex gap-3 text-xs text-gray-500 mt-0.5">
                            {customer.phoneNumber && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{customer.phoneNumber}</span>}
                            {customer.email && <span className="flex items-center gap-1 truncate"><Mail className="w-3 h-3" />{customer.email}</span>}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2 flex-shrink-0 text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">New Customer</span>
          </button>
        </div>

        {selectedCustomer && (
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-green-700 uppercase tracking-wide">Selected</p>
              <p className="text-sm font-semibold text-green-900">
                {selectedCustomer.name}
                <span className="font-normal text-green-700 ml-2">{selectedCustomer.phoneNumber}</span>
              </p>
            </div>
            <button type="button" onClick={() => onCustomerSelect(null, null)} className="p-1 hover:bg-green-100 rounded">
              <X className="w-4 h-4 text-green-600" />
            </button>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════
          CREATE CUSTOMER MODAL
      ══════════════════════════════════════════ */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(2px)' }}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full flex flex-col"
            style={{ maxWidth: '520px', maxHeight: '90vh' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-green-600 to-green-700 rounded-t-2xl flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                <h2 className="text-base font-bold text-white">New Customer</h2>
              </div>
              <button
                onClick={closeModal}
                className="w-7 h-7 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            {/* API error inside modal */}
            {error && showCreateModal && (
              <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs flex items-center justify-between flex-shrink-0">
                <span>{error}</span>
                <button onClick={() => setError('')}><X className="w-3 h-3" /></button>
              </div>
            )}

            {/* Scrollable form */}
            <div className="overflow-y-auto flex-1 px-6 py-5">
              <form onSubmit={handleCreateCustomer} id="create-customer-form" noValidate>

                {/* ─ BASIC INFO ─ */}
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Basic Info</p>
                <div className="grid grid-cols-2 gap-3 mb-5">

                  {/* Full Name */}
                  <div className="col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label className={labelCls}>Full Name <span className="text-red-400">*</span></label>
                      <CharCounter value={formData.name} max={RULES.name.max} />
                    </div>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleChange('name', e.target.value)}
                      onBlur={() => handleBlur('name')}
                      className={inputCls('name')}
                      placeholder="Enter full name"
                      maxLength={RULES.name.max}
                      disabled={processing}
                    />
                    <FieldError msg={fieldErrors.name} />
                  </div>

                  {/* Phone Number */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className={labelCls}>Phone <span className="text-red-400">*</span></label>
                      <span className="text-xs text-gray-300 tabular-nums">
                        {(formData.phoneNumber || '').length}/10
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        type="tel"
                        value={formData.phoneNumber}
                        onChange={(e) => handleChange('phoneNumber', e.target.value)}
                        onBlur={() => handleBlur('phoneNumber')}
                        className={inputCls('phoneNumber')}
                        placeholder="07XXXXXXXX"
                        maxLength={10}
                        disabled={processing}
                      />
                      {touched.phoneNumber && !fieldErrors.phoneNumber && formData.phoneNumber?.length === 10 && (
                        <CheckCircle className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-green-500 pointer-events-none" />
                      )}
                    </div>
                    {fieldErrors.phoneNumber
                      ? <FieldError msg={fieldErrors.phoneNumber} />
                      : <p className="text-xs text-gray-300 mt-1">Starts with 07 · 10 digits total</p>
                    }
                  </div>

                  {/* Customer Type */}
                  <div>
                    <label className={`${labelCls} mb-1`}>Type</label>
                    <select
                      value={formData.customerType}
                      onChange={(e) => handleChange('customerType', e.target.value)}
                      className={inputCls('customerType')}
                      disabled={processing}
                    >
                      <option value="INDIVIDUAL">Individual</option>
                      <option value="BUSINESS">Business</option>
                    </select>
                  </div>

                  {/* Email */}
                  <div className="col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label className={labelCls}>Email</label>
                      <CharCounter value={formData.email} max={RULES.email.max} />
                    </div>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      onBlur={() => handleBlur('email')}
                      className={inputCls('email')}
                      placeholder="email@example.com"
                      maxLength={RULES.email.max}
                      disabled={processing}
                    />
                    <FieldError msg={fieldErrors.email} />
                  </div>
                </div>

                <div className="border-t border-dashed border-gray-200 mb-5" />

                {/* ─ IDENTIFICATION ─ */}
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Identification</p>
                <div className="grid grid-cols-2 gap-3 mb-5">

                  {/* National ID */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className={labelCls}>National ID</label>
                      <span className="text-xs text-gray-300 tabular-nums">
                        {(formData.nationalId || '').length}/16
                      </span>
                    </div>
                    <input
                      type="text"
                      value={formData.nationalId}
                      onChange={(e) => handleChange('nationalId', e.target.value)}
                      onBlur={() => handleBlur('nationalId')}
                      className={inputCls('nationalId')}
                      placeholder="16 digits"
                      maxLength={16}
                      inputMode="numeric"
                      disabled={processing}
                    />
                    {fieldErrors.nationalId
                      ? <FieldError msg={fieldErrors.nationalId} />
                      : <p className="text-xs text-gray-300 mt-1">Digits only · 16 characters</p>
                    }
                  </div>

                  {/* Passport Number */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className={labelCls}>Passport</label>
                      <CharCounter value={formData.passportNumber} max={RULES.passportNumber.max} />
                    </div>
                    <input
                      type="text"
                      value={formData.passportNumber}
                      onChange={(e) => handleChange('passportNumber', e.target.value)}
                      onBlur={() => handleBlur('passportNumber')}
                      className={inputCls('passportNumber')}
                      placeholder="Alphanumeric"
                      maxLength={RULES.passportNumber.max}
                      disabled={processing}
                    />
                    <FieldError msg={fieldErrors.passportNumber} />
                  </div>
                </div>

                <div className="border-t border-dashed border-gray-200 mb-5" />

                {/* ─ ADDITIONAL ─ */}
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Additional</p>
                <div className="grid grid-cols-2 gap-3">

                  {/* Company Name */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className={labelCls}>
                        Company
                        {formData.customerType === 'BUSINESS' && <span className="text-red-400 ml-0.5">*</span>}
                      </label>
                      <CharCounter value={formData.companyName} max={RULES.companyName.max} />
                    </div>
                    <input
                      type="text"
                      value={formData.companyName}
                      onChange={(e) => handleChange('companyName', e.target.value)}
                      onBlur={() => handleBlur('companyName')}
                      className={inputCls('companyName')}
                      placeholder="Company name"
                      maxLength={RULES.companyName.max}
                      disabled={processing}
                    />
                    <FieldError msg={fieldErrors.companyName} />
                  </div>

                  {/* Address */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className={labelCls}>Address</label>
                      <CharCounter value={formData.address} max={RULES.address.max} />
                    </div>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => handleChange('address', e.target.value)}
                      onBlur={() => handleBlur('address')}
                      className={inputCls('address')}
                      placeholder="Address"
                      maxLength={RULES.address.max}
                      disabled={processing}
                    />
                    <FieldError msg={fieldErrors.address} />
                  </div>

                  {/* Notes */}
                  <div className="col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label className={labelCls}>Notes</label>
                      <CharCounter value={formData.notes} max={RULES.notes.max} />
                    </div>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => handleChange('notes', e.target.value)}
                      onBlur={() => handleBlur('notes')}
                      className={`${inputCls('notes')} resize-none`}
                      rows="2"
                      placeholder="Optional notes..."
                      maxLength={RULES.notes.max}
                      disabled={processing}
                    />
                    <FieldError msg={fieldErrors.notes} />
                  </div>
                </div>

              </form>
            </div>

            {/* Footer */}
            <div className="flex gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl flex-shrink-0">
              <button
                type="button"
                onClick={closeModal}
                disabled={processing}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="create-customer-form"
                disabled={processing || !isFormValid}
                className="flex-1 px-4 py-2.5 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {processing
                  ? <><Loader className="w-4 h-4 animate-spin" /> Creating...</>
                  : <><Plus className="w-4 h-4" /> Create Customer</>
                }
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerSelector;