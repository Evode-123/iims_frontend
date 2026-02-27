import React, { useState, useEffect } from 'react';
import {
  User, Plus, Edit, Trash2, X, Loader, AlertCircle, CheckCircle,
  Search, Filter, Calendar, UserCheck, Users, ChevronDown, Briefcase
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import employeeApiService from '../../services/employeeApiService';

/* ═══════════════════════════════════════════
   VALIDATION CONSTANTS
═══════════════════════════════════════════ */
const NAME_MAX    = 50;
const EMAIL_MAX   = 100;
const PHONE_MAX   = 20;
const NID_MAX     = 20;
const ADDRESS_MAX = 120;
const NOTES_MAX   = 200;
const SALARY_MAX  = 99999999;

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
  `w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white ${
    hasError
      ? 'border-red-300 focus:ring-red-300'
      : 'border-gray-200 focus:ring-green-400'
  }`;

const SectionLabel = ({ children }) => (
  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{children}</p>
);

/* ── Modal wrapper ── */
const Modal = ({ onClose, children }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center p-4"
    style={{ backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)' }}
  >
    <div
      className="bg-white rounded-2xl shadow-2xl flex flex-col w-full max-w-xl"
      style={{ maxHeight: '92vh' }}
    >
      {children}
    </div>
  </div>
);

const ModalHeader = ({ title, subtitle, icon: Icon = User, onClose, accentClass = 'from-green-600 to-emerald-500' }) => (
  <div className={`bg-gradient-to-r ${accentClass} rounded-t-2xl px-5 py-4 flex items-start justify-between flex-shrink-0`}>
    <div className="flex items-center gap-3">
      <div className="p-1.5 bg-white/20 rounded-lg">
        <Icon className="w-4 h-4 text-white" />
      </div>
      <div>
        <h2 className="text-base font-bold text-white leading-tight">{title}</h2>
        {subtitle && <p className="text-xs text-white/75 mt-0.5">{subtitle}</p>}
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

const BtnPrimary = ({ children, type = 'button', onClick, disabled, loading, colorClass = 'bg-green-600 hover:bg-green-700' }) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled || loading}
    className={`flex-1 px-4 py-2.5 ${colorClass} text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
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

const SelectField = ({ value, onChange, disabled, children, hasError }) => (
  <div className="relative">
    <select
      value={value}
      onChange={onChange}
      disabled={disabled}
      className={`${inputCls(hasError)} appearance-none pr-7`}
    >
      {children}
    </select>
    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
  </div>
);

/* ═══════════════════════════════════════════
   CREATE EMPLOYEE MODAL
═══════════════════════════════════════════ */
const CreateEmployeeModal = ({ onClose, onSuccess, processing, setProcessing, token }) => {
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '',
    nationalId: '', dateOfBirth: '', gender: 'MALE', address: '',
    department: 'PRODUCTION', position: 'PRODUCTION_WORKER', shift: 'MORNING',
    hireDate: new Date().toISOString().split('T')[0],
    monthlySalary: '', notes: ''
  });
  const [errors, setErrors] = useState({});
  const [localError, setLocalError] = useState('');

  const set = (field, val) => {
    setForm(p => ({ ...p, [field]: val }));
    setErrors(p => ({ ...p, [field]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!form.firstName.trim())   e.firstName   = 'First name is required';
    if (!form.lastName.trim())    e.lastName    = 'Last name is required';
    if (!form.email.trim())       e.email       = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email address';
    if (!form.phone.trim())       e.phone       = 'Phone is required';
    if (!form.nationalId.trim())  e.nationalId  = 'National ID is required';
    if (!form.dateOfBirth)        e.dateOfBirth = 'Date of birth is required';
    if (!form.address.trim())     e.address     = 'Address is required';
    if (!form.hireDate)           e.hireDate    = 'Hire date is required';
    if (!form.monthlySalary)      e.monthlySalary = 'Salary is required';
    else {
      const n = parseFloat(form.monthlySalary);
      if (isNaN(n) || n < 0)   e.monthlySalary = 'Must be 0 or more';
      if (n > SALARY_MAX)      e.monthlySalary = `Max ${SALARY_MAX.toLocaleString()} RWF`;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (!validate()) return;
    setProcessing(true);
    try {
      await employeeApiService.createEmployee(token, form);
      onSuccess('✓ Employee created successfully!');
      onClose();
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Modal onClose={() => !processing && onClose()}>
      <ModalHeader
        title="Add New Employee"
        subtitle="Fill in the details to register a new employee"
        icon={Plus}
        onClose={() => !processing && onClose()}
      />
      <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0">
        <ModalBody>

          {localError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-2 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span className="flex-1">{localError}</span>
              <button type="button" onClick={() => setLocalError('')}><X className="w-3.5 h-3.5" /></button>
            </div>
          )}

          {/* Personal Info */}
          <div>
            <SectionLabel>Personal Information</SectionLabel>
            <div className="grid grid-cols-2 gap-3">

              <div>
                <label className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-gray-500">First Name <span className="text-red-400">*</span></span>
                  <CharCount current={form.firstName.length} max={NAME_MAX} />
                </label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={e => { if (e.target.value.length <= NAME_MAX) set('firstName', e.target.value); }}
                  className={inputCls(!!errors.firstName)}
                  placeholder="John"
                  disabled={processing}
                />
                <FieldError msg={errors.firstName} />
              </div>

              <div>
                <label className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-gray-500">Last Name <span className="text-red-400">*</span></span>
                  <CharCount current={form.lastName.length} max={NAME_MAX} />
                </label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={e => { if (e.target.value.length <= NAME_MAX) set('lastName', e.target.value); }}
                  className={inputCls(!!errors.lastName)}
                  placeholder="Doe"
                  disabled={processing}
                />
                <FieldError msg={errors.lastName} />
              </div>

              <div>
                <label className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-gray-500">Email <span className="text-red-400">*</span></span>
                  <CharCount current={form.email.length} max={EMAIL_MAX} />
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={e => { if (e.target.value.length <= EMAIL_MAX) set('email', e.target.value); }}
                  className={inputCls(!!errors.email)}
                  placeholder="john@example.com"
                  disabled={processing}
                />
                <FieldError msg={errors.email} />
              </div>

              <div>
                <label className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-gray-500">Phone <span className="text-red-400">*</span></span>
                  <CharCount current={form.phone.length} max={PHONE_MAX} />
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={e => { if (e.target.value.length <= PHONE_MAX) set('phone', e.target.value); }}
                  className={inputCls(!!errors.phone)}
                  placeholder="+250 7XX XXX XXX"
                  disabled={processing}
                />
                <FieldError msg={errors.phone} />
              </div>

              <div>
                <label className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-gray-500">National ID <span className="text-red-400">*</span></span>
                  <CharCount current={form.nationalId.length} max={NID_MAX} />
                </label>
                <input
                  type="text"
                  value={form.nationalId}
                  onChange={e => { if (e.target.value.length <= NID_MAX) set('nationalId', e.target.value); }}
                  className={inputCls(!!errors.nationalId)}
                  placeholder="1XXXXXXXXXXXXXXXXX"
                  disabled={processing}
                />
                <FieldError msg={errors.nationalId} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Date of Birth <span className="text-red-400">*</span>
                </label>
                <input
                  type="date"
                  value={form.dateOfBirth}
                  onChange={e => set('dateOfBirth', e.target.value)}
                  className={inputCls(!!errors.dateOfBirth)}
                  disabled={processing}
                />
                <FieldError msg={errors.dateOfBirth} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Gender <span className="text-red-400">*</span>
                </label>
                <SelectField value={form.gender} onChange={e => set('gender', e.target.value)} disabled={processing}>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </SelectField>
              </div>

              <div className="col-span-2">
                <label className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-gray-500">Address <span className="text-red-400">*</span></span>
                  <CharCount current={form.address.length} max={ADDRESS_MAX} />
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={e => { if (e.target.value.length <= ADDRESS_MAX) set('address', e.target.value); }}
                  className={inputCls(!!errors.address)}
                  placeholder="Kigali, Rwanda"
                  disabled={processing}
                />
                <FieldError msg={errors.address} />
              </div>

            </div>
          </div>

          {/* Employment Info */}
          <div>
            <SectionLabel>Employment Information</SectionLabel>
            <div className="grid grid-cols-2 gap-3">

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Department <span className="text-red-400">*</span>
                </label>
                <SelectField value={form.department} onChange={e => set('department', e.target.value)} disabled={processing}>
                  <option value="PRODUCTION">Production</option>
                  <option value="STOCK_MANAGEMENT">Stock Management</option>
                  <option value="ACCOUNTING">Accounting</option>
                  <option value="ADMINISTRATION">Administration</option>
                  <option value="MAINTENANCE">Maintenance</option>
                  <option value="SECURITY">Security</option>
                </SelectField>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Position <span className="text-red-400">*</span>
                </label>
                <SelectField value={form.position} onChange={e => set('position', e.target.value)} disabled={processing}>
                  <option value="PRODUCTION_WORKER">Production Worker</option>
                  <option value="PRODUCTION_SUPERVISOR">Production Supervisor</option>
                  <option value="PRODUCTION_MANAGER">Production Manager</option>
                  <option value="STOCK_MANAGER">Stock Manager</option>
                  <option value="ACCOUNTANT">Accountant</option>
                  <option value="ADMIN">Admin</option>
                  <option value="RECEPTIONIST">Receptionist</option>
                  <option value="HR_OFFICER">HR Officer</option>
                  <option value="MAINTENANCE_TECHNICIAN">Maintenance Technician</option>
                  <option value="MAINTENANCE_SUPERVISOR">Maintenance Supervisor</option>
                  <option value="SECURITY_GUARD">Security Guard</option>
                  <option value="SECURITY_SUPERVISOR">Security Supervisor</option>
                </SelectField>
              </div>

              {form.department === 'PRODUCTION' && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    Shift <span className="text-red-400">*</span>
                  </label>
                  <SelectField value={form.shift} onChange={e => set('shift', e.target.value)} disabled={processing}>
                    <option value="MORNING">Morning</option>
                    <option value="AFTERNOON">Afternoon</option>
                  </SelectField>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Hire Date <span className="text-red-400">*</span>
                </label>
                <input
                  type="date"
                  value={form.hireDate}
                  onChange={e => set('hireDate', e.target.value)}
                  className={inputCls(!!errors.hireDate)}
                  disabled={processing}
                />
                <FieldError msg={errors.hireDate} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Monthly Salary (RWF) <span className="text-red-400">*</span>
                </label>
                <input
                  type="number"
                  value={form.monthlySalary}
                  onChange={e => set('monthlySalary', e.target.value)}
                  className={inputCls(!!errors.monthlySalary)}
                  placeholder="0"
                  min="0"
                  disabled={processing}
                />
                <FieldError msg={errors.monthlySalary} />
              </div>

            </div>
          </div>

          {/* Notes */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <SectionLabel>Notes</SectionLabel>
              <CharCount current={form.notes.length} max={NOTES_MAX} />
            </div>
            <textarea
              value={form.notes}
              onChange={e => { if (e.target.value.length <= NOTES_MAX) set('notes', e.target.value); }}
              className={`${inputCls(false)} resize-none`}
              rows="2"
              placeholder="Optional notes..."
              disabled={processing}
            />
          </div>

        </ModalBody>

        <ModalFooter>
          <BtnSecondary onClick={() => !processing && onClose()} disabled={processing}>Cancel</BtnSecondary>
          <BtnPrimary type="submit" loading={processing}>
            <Plus className="w-4 h-4" /> Create Employee
          </BtnPrimary>
        </ModalFooter>
      </form>
    </Modal>
  );
};

/* ═══════════════════════════════════════════
   EDIT EMPLOYEE MODAL
═══════════════════════════════════════════ */
const EditEmployeeModal = ({ employee, onClose, onSuccess, processing, setProcessing, token }) => {
  const [form, setFormState] = useState({
    firstName:     employee.firstName    || '',
    lastName:      employee.lastName     || '',
    email:         employee.email        || '',
    phone:         employee.phone        || '',
    address:       employee.address      || '',
    monthlySalary: employee.monthlySalary || '',
    notes:         employee.notes        || ''
  });
  const [errors, setErrors]       = useState({});
  const [localError, setLocalError] = useState('');

  const set = (field, val) => {
    setFormState(p => ({ ...p, [field]: val }));
    setErrors(p => ({ ...p, [field]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!form.firstName.trim())   e.firstName   = 'First name is required';
    if (!form.lastName.trim())    e.lastName    = 'Last name is required';
    if (!form.email.trim())       e.email       = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email address';
    if (!form.phone.trim())       e.phone       = 'Phone is required';
    if (!form.address.trim())     e.address     = 'Address is required';
    if (!form.monthlySalary)      e.monthlySalary = 'Salary is required';
    else {
      const n = parseFloat(form.monthlySalary);
      if (isNaN(n) || n < 0)   e.monthlySalary = 'Must be 0 or more';
      if (n > SALARY_MAX)      e.monthlySalary = `Max ${SALARY_MAX.toLocaleString()} RWF`;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (!validate()) return;
    setProcessing(true);
    try {
      await employeeApiService.updateEmployee(token, employee.id, form);
      onSuccess('✓ Employee updated successfully!');
      onClose();
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Modal onClose={() => !processing && onClose()}>
      <ModalHeader
        title="Edit Employee"
        subtitle={`${employee.firstName} ${employee.lastName} · ${employee.employeeNumber}`}
        icon={Edit}
        onClose={() => !processing && onClose()}
        accentClass="from-blue-600 to-blue-500"
      />
      <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0">
        <ModalBody>

          {localError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-2 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span className="flex-1">{localError}</span>
              <button type="button" onClick={() => setLocalError('')}><X className="w-3.5 h-3.5" /></button>
            </div>
          )}

          <div>
            <SectionLabel>Personal Details</SectionLabel>
            <div className="grid grid-cols-2 gap-3">

              <div>
                <label className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-gray-500">First Name <span className="text-red-400">*</span></span>
                  <CharCount current={form.firstName.length} max={NAME_MAX} />
                </label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={e => { if (e.target.value.length <= NAME_MAX) set('firstName', e.target.value); }}
                  className={inputCls(!!errors.firstName)}
                  disabled={processing}
                />
                <FieldError msg={errors.firstName} />
              </div>

              <div>
                <label className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-gray-500">Last Name <span className="text-red-400">*</span></span>
                  <CharCount current={form.lastName.length} max={NAME_MAX} />
                </label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={e => { if (e.target.value.length <= NAME_MAX) set('lastName', e.target.value); }}
                  className={inputCls(!!errors.lastName)}
                  disabled={processing}
                />
                <FieldError msg={errors.lastName} />
              </div>

              <div>
                <label className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-gray-500">Email <span className="text-red-400">*</span></span>
                  <CharCount current={form.email.length} max={EMAIL_MAX} />
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={e => { if (e.target.value.length <= EMAIL_MAX) set('email', e.target.value); }}
                  className={inputCls(!!errors.email)}
                  disabled={processing}
                />
                <FieldError msg={errors.email} />
              </div>

              <div>
                <label className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-gray-500">Phone <span className="text-red-400">*</span></span>
                  <CharCount current={form.phone.length} max={PHONE_MAX} />
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={e => { if (e.target.value.length <= PHONE_MAX) set('phone', e.target.value); }}
                  className={inputCls(!!errors.phone)}
                  disabled={processing}
                />
                <FieldError msg={errors.phone} />
              </div>

              <div className="col-span-2">
                <label className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-gray-500">Address <span className="text-red-400">*</span></span>
                  <CharCount current={form.address.length} max={ADDRESS_MAX} />
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={e => { if (e.target.value.length <= ADDRESS_MAX) set('address', e.target.value); }}
                  className={inputCls(!!errors.address)}
                  disabled={processing}
                />
                <FieldError msg={errors.address} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Monthly Salary (RWF) <span className="text-red-400">*</span>
                </label>
                <input
                  type="number"
                  value={form.monthlySalary}
                  onChange={e => set('monthlySalary', e.target.value)}
                  className={inputCls(!!errors.monthlySalary)}
                  min="0"
                  disabled={processing}
                />
                <FieldError msg={errors.monthlySalary} />
              </div>

            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <SectionLabel>Notes</SectionLabel>
              <CharCount current={form.notes.length} max={NOTES_MAX} />
            </div>
            <textarea
              value={form.notes}
              onChange={e => { if (e.target.value.length <= NOTES_MAX) set('notes', e.target.value); }}
              className={`${inputCls(false)} resize-none`}
              rows="2"
              placeholder="Optional notes..."
              disabled={processing}
            />
          </div>

        </ModalBody>

        <ModalFooter>
          <BtnSecondary onClick={() => !processing && onClose()} disabled={processing}>Cancel</BtnSecondary>
          <BtnPrimary type="submit" loading={processing} colorClass="bg-blue-600 hover:bg-blue-700">
            <CheckCircle className="w-4 h-4" /> Save Changes
          </BtnPrimary>
        </ModalFooter>
      </form>
    </Modal>
  );
};

/* ═══════════════════════════════════════════
   DELETE CONFIRMATION MODAL
═══════════════════════════════════════════ */
const DeleteModal = ({ employee, onClose, onConfirm, processing }) => (
  <Modal onClose={() => !processing && onClose()}>
    <ModalHeader
      title="Delete Employee"
      subtitle="This action cannot be undone"
      icon={Trash2}
      onClose={() => !processing && onClose()}
      accentClass="from-red-600 to-red-500"
    />
    <ModalBody>
      <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-center">
        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
          <Trash2 className="w-6 h-6 text-red-500" />
        </div>
        <p className="text-sm text-red-800 font-medium">
          Delete <span className="font-bold">{employee.firstName} {employee.lastName}</span>?
        </p>
        <p className="text-xs text-red-600 mt-1">{employee.employeeNumber} · {employee.department?.replace('_', ' ')}</p>
      </div>
    </ModalBody>
    <ModalFooter>
      <BtnSecondary onClick={onClose} disabled={processing}>Cancel</BtnSecondary>
      <BtnPrimary onClick={onConfirm} loading={processing} colorClass="bg-red-600 hover:bg-red-700">
        <Trash2 className="w-4 h-4" /> Delete
      </BtnPrimary>
    </ModalFooter>
  </Modal>
);

/* ═══════════════════════════════════════════
   APPROVE LEAVE MODAL
═══════════════════════════════════════════ */
const LeaveModal = ({ employee, onClose, onSuccess, processing, setProcessing, token }) => {
  const [form, setFormState] = useState({ leaveType: 'ON_LEAVE', startDate: '', endDate: '', reason: '' });
  const [errors, setErrors]  = useState({});
  const [localError, setLocalError] = useState('');

  const set = (field, val) => {
    setFormState(p => ({ ...p, [field]: val }));
    setErrors(p => ({ ...p, [field]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!form.startDate) e.startDate = 'Start date is required';
    if (!form.endDate)   e.endDate   = 'End date is required';
    else if (form.startDate && form.endDate < form.startDate) e.endDate = 'End must be after start';
    if (!form.reason.trim()) e.reason = 'Reason is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (!validate()) return;
    setProcessing(true);
    try {
      await employeeApiService.approveLeave(token, employee.id, form);
      onSuccess('✓ Leave approved successfully!');
      onClose();
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Modal onClose={() => !processing && onClose()}>
      <ModalHeader
        title="Approve Leave"
        subtitle={`${employee.firstName} ${employee.lastName} · ${employee.remainingLeaveDays} days remaining`}
        icon={Calendar}
        onClose={() => !processing && onClose()}
        accentClass="from-yellow-500 to-amber-500"
      />
      <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0">
        <ModalBody>

          {localError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-2 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span className="flex-1">{localError}</span>
              <button type="button" onClick={() => setLocalError('')}><X className="w-3.5 h-3.5" /></button>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              Leave Type <span className="text-red-400">*</span>
            </label>
            <SelectField value={form.leaveType} onChange={e => set('leaveType', e.target.value)} disabled={processing}>
              <option value="ON_LEAVE">Annual Leave</option>
              <option value="SICK_LEAVE">Sick Leave</option>
            </SelectField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">
                Start Date <span className="text-red-400">*</span>
              </label>
              <input
                type="date"
                value={form.startDate}
                onChange={e => set('startDate', e.target.value)}
                className={inputCls(!!errors.startDate)}
                disabled={processing}
              />
              <FieldError msg={errors.startDate} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">
                End Date <span className="text-red-400">*</span>
              </label>
              <input
                type="date"
                value={form.endDate}
                onChange={e => set('endDate', e.target.value)}
                className={inputCls(!!errors.endDate)}
                disabled={processing}
              />
              <FieldError msg={errors.endDate} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              Reason <span className="text-red-400">*</span>
            </label>
            <textarea
              value={form.reason}
              onChange={e => set('reason', e.target.value)}
              className={`${inputCls(!!errors.reason)} resize-none`}
              rows="3"
              placeholder="Reason for leave..."
              disabled={processing}
            />
            <FieldError msg={errors.reason} />
          </div>

        </ModalBody>
        <ModalFooter>
          <BtnSecondary onClick={() => !processing && onClose()} disabled={processing}>Cancel</BtnSecondary>
          <BtnPrimary type="submit" loading={processing} colorClass="bg-yellow-500 hover:bg-yellow-600">
            <CheckCircle className="w-4 h-4" /> Approve Leave
          </BtnPrimary>
        </ModalFooter>
      </form>
    </Modal>
  );
};

/* ═══════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════ */
const EmployeeManagement = () => {
  const { token } = useAuth();
  const [employees, setEmployees]               = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [loading, setLoading]                   = useState(true);
  const [success, setSuccess]                   = useState('');
  const [error, setError]                       = useState('');
  const [processing, setProcessing]             = useState(false);

  const [searchTerm, setSearchTerm]             = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [statusFilter, setStatusFilter]         = useState('ALL');

  const [showCreateModal, setShowCreateModal]   = useState(false);
  const [showEditModal, setShowEditModal]       = useState(false);
  const [showDeleteModal, setShowDeleteModal]   = useState(false);
  const [showLeaveModal, setShowLeaveModal]     = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  useEffect(() => { fetchEmployees(); }, []);

  useEffect(() => {
    let result = [...employees];
    if (searchTerm) {
      result = result.filter(emp =>
        emp.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.employeeNumber?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (departmentFilter !== 'ALL') result = result.filter(e => e.department === departmentFilter);
    if (statusFilter !== 'ALL')     result = result.filter(e => e.employmentStatus === statusFilter);
    setFilteredEmployees(result);
  }, [searchTerm, departmentFilter, statusFilter, employees]);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const data = await employeeApiService.getAllEmployees(token);
      setEmployees(data);
      setFilteredEmployees(data);
    } catch (err) {
      setError('Failed to fetch employees: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEmployee = async () => {
    setProcessing(true);
    try {
      await employeeApiService.deleteEmployee(token, selectedEmployee.id);
      showSuccess('✓ Employee deleted successfully!');
      setShowDeleteModal(false);
      setSelectedEmployee(null);
      fetchEmployees();
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const showSuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 3000);
  };

  const getStatusColor = (status) => {
    const colors = {
      'ACTIVE':     'bg-green-100 text-green-800 border-green-200',
      'ON_LEAVE':   'bg-yellow-100 text-yellow-800 border-yellow-200',
      'SICK_LEAVE': 'bg-orange-100 text-orange-800 border-orange-200',
      'SUSPENDED':  'bg-red-100 text-red-800 border-red-200',
      'TERMINATED': 'bg-gray-100 text-gray-800 border-gray-200'
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getDepartmentColor = (dept) => {
    const colors = {
      'PRODUCTION':       'bg-blue-100 text-blue-800',
      'STOCK_MANAGEMENT': 'bg-purple-100 text-purple-800',
      'ACCOUNTING':       'bg-green-100 text-green-800',
      'ADMINISTRATION':   'bg-indigo-100 text-indigo-800',
      'MAINTENANCE':      'bg-orange-100 text-orange-800',
      'SECURITY':         'bg-red-100 text-red-800'
    };
    return colors[dept] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-12 h-12 text-green-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Employee Management</h1>
          <p className="text-gray-600 mt-1">Manage your workforce</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors shadow-md text-sm font-bold"
        >
          <Plus className="w-4 h-4" /> Add Employee
        </button>
      </div>

      {/* Alerts */}
      {success && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-xl flex items-start gap-2 text-sm">
          <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-green-600" />
          <span className="flex-1">{success}</span>
          <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-2 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search employees..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-400 focus:border-transparent outline-none bg-gray-50 focus:bg-white"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-400 outline-none appearance-none bg-gray-50 focus:bg-white"
            >
              <option value="ALL">All Departments</option>
              <option value="PRODUCTION">Production</option>
              <option value="STOCK_MANAGEMENT">Stock Management</option>
              <option value="ACCOUNTING">Accounting</option>
              <option value="ADMINISTRATION">Administration</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="SECURITY">Security</option>
            </select>
          </div>
          <div className="relative">
            <UserCheck className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-400 outline-none appearance-none bg-gray-50 focus:bg-white"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="ON_LEAVE">On Leave</option>
              <option value="SICK_LEAVE">Sick Leave</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="TERMINATED">Terminated</option>
            </select>
          </div>
        </div>
        <p className="mt-3 text-xs text-gray-500">
          Showing {filteredEmployees.length} of {employees.length} employees
        </p>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Employee', 'Department', 'Position', 'Status', 'Salary', 'Actions'].map(h => (
                  <th key={h} className={`px-5 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider ${h === 'Actions' ? 'text-right' : ''}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-10 text-center text-sm text-gray-400">
                    <Users className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                    No employees found
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((employee) => (
                  <tr key={employee.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4 text-green-600" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800">{employee.firstName} {employee.lastName}</p>
                          <p className="text-xs text-gray-400">{employee.employeeNumber}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getDepartmentColor(employee.department)}`}>
                        {employee.department?.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-gray-600">{employee.position?.replace(/_/g, ' ')}</td>
                    <td className="px-5 py-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusColor(employee.employmentStatus)}`}>
                        {employee.employmentStatus?.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-sm font-semibold text-gray-700">
                      {parseFloat(employee.monthlySalary).toLocaleString()} RWF
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => { setSelectedEmployee(employee); setShowLeaveModal(true); }}
                          className="p-1.5 text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors"
                          title="Approve Leave"
                        >
                          <Calendar className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => { setSelectedEmployee(employee); setShowEditModal(true); }}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit Employee"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => { setSelectedEmployee(employee); setShowDeleteModal(true); }}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Employee"
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {filteredEmployees.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
            <Users className="w-12 h-12 text-gray-200 mx-auto mb-2" />
            <p className="text-sm text-gray-400">No employees found</p>
          </div>
        ) : (
          filteredEmployees.map((employee) => (
            <div key={employee.id} className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="w-5 h-5 text-green-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800 text-sm">{employee.firstName} {employee.lastName}</h3>
                  <p className="text-xs text-gray-500">{employee.employeeNumber}</p>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${getDepartmentColor(employee.department)}`}>
                      {employee.department?.replace('_', ' ')}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${getStatusColor(employee.employmentStatus)}`}>
                      {employee.employmentStatus?.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-500 mb-3">
                <strong>Salary:</strong> {parseFloat(employee.monthlySalary).toLocaleString()} RWF
              </p>
              <div className="flex gap-2 pt-3 border-t border-gray-100">
                <button
                  onClick={() => { setSelectedEmployee(employee); setShowLeaveModal(true); }}
                  className="flex-1 py-1.5 text-yellow-600 border border-yellow-200 rounded-lg hover:bg-yellow-50 text-xs font-medium"
                >
                  Leave
                </button>
                <button
                  onClick={() => { setSelectedEmployee(employee); setShowEditModal(true); }}
                  className="flex-1 py-1.5 text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 text-xs font-medium"
                >
                  Edit
                </button>
                <button
                  onClick={() => { setSelectedEmployee(employee); setShowDeleteModal(true); }}
                  className="flex-1 py-1.5 text-red-500 border border-red-200 rounded-lg hover:bg-red-50 text-xs font-medium"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modals */}
      {showCreateModal && (
        <CreateEmployeeModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={(msg) => { showSuccess(msg); fetchEmployees(); }}
          processing={processing}
          setProcessing={setProcessing}
          token={token}
        />
      )}

      {showEditModal && selectedEmployee && (
        <EditEmployeeModal
          employee={selectedEmployee}
          onClose={() => { setShowEditModal(false); setSelectedEmployee(null); }}
          onSuccess={(msg) => { showSuccess(msg); fetchEmployees(); }}
          processing={processing}
          setProcessing={setProcessing}
          token={token}
        />
      )}

      {showDeleteModal && selectedEmployee && (
        <DeleteModal
          employee={selectedEmployee}
          onClose={() => { setShowDeleteModal(false); setSelectedEmployee(null); }}
          onConfirm={handleDeleteEmployee}
          processing={processing}
        />
      )}

      {showLeaveModal && selectedEmployee && (
        <LeaveModal
          employee={selectedEmployee}
          onClose={() => { setShowLeaveModal(false); setSelectedEmployee(null); }}
          onSuccess={(msg) => { showSuccess(msg); fetchEmployees(); }}
          processing={processing}
          setProcessing={setProcessing}
          token={token}
        />
      )}
    </div>
  );
};

export default EmployeeManagement;