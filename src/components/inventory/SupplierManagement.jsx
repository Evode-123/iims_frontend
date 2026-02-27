import React, { useState, useEffect } from 'react';
import { 
  Building2, Plus, Edit, Trash2, Search, X, Mail, Phone, MapPin, User, Loader
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import inventoryApiService from '../../services/inventoryApiService';

/* ─── validation constants ─── */
const NAME_MAX          = 70;
const EMAIL_MAX         = 100;
const PHONE_MAX         = 15;
const ADDRESS_MAX       = 100;
const CONTACT_MAX       = 70;

/* ─── Field wrapper ─── */
const Field = ({ label, icon: Icon, required, error, children }) => (
  <div className="flex flex-col gap-1">
    <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">
      {Icon && <Icon className="w-3.5 h-3.5" />}
      {label}{required && <span className="text-red-400">*</span>}
    </label>
    {children}
    {error && <p className="text-xs text-red-500 mt-0.5">{error}</p>}
  </div>
);

/* ─── Styled input ─── */
const SInput = ({ className = '', ...props }) => (
  <input
    className={`w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white
      focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent
      disabled:bg-gray-50 disabled:text-gray-400 placeholder-gray-300 transition-all ${className}`}
    {...props}
  />
);

/* ─── Character counter ─── */
const CharCount = ({ current, max }) => {
  const near = current >= max * 0.85;
  const over = current > max;
  return (
    <span className={`text-xs text-right block mt-0.5
      ${over ? 'text-red-500 font-semibold' : near ? 'text-amber-500' : 'text-gray-300'}`}>
      {current}/{max}
    </span>
  );
};

/* ─── Phone digits-only helper ─── */
const validatePhone = (val) => {
  if (!val) return '';
  if (!/^\+?[\d\s\-()]{7,15}$/.test(val)) return 'Enter a valid phone number';
  return '';
};

const SupplierManagement = () => {
  const { token } = useAuth();
  const [suppliers, setSuppliers] = useState([]);
  const [filteredSuppliers, setFilteredSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [processing, setProcessing] = useState(false);

  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', address: '', contactPerson: ''
  });

  /* ── per-field errors ── */
  const [nameError,    setNameError]    = useState('');
  const [emailError,   setEmailError]   = useState('');
  const [phoneError,   setPhoneError]   = useState('');
  const [addressError, setAddressError] = useState('');
  const [contactError, setContactError] = useState('');

  useEffect(() => { fetchSuppliers(); }, []);

  useEffect(() => {
    let result = [...suppliers];
    if (searchTerm) {
      result = result.filter(s =>
        s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.contactPerson?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    setFilteredSuppliers(result);
  }, [searchTerm, suppliers]);

  const fetchSuppliers = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await inventoryApiService.getAllSuppliers(token);
      setSuppliers(data);
      setFilteredSuppliers(data);
    } catch (err) {
      setError('Failed to fetch suppliers: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ── field handlers ── */
  const handleNameChange = (e) => {
    const val = e.target.value;
    setFormData({ ...formData, name: val });
    setNameError(val.length > NAME_MAX ? `Name must not exceed ${NAME_MAX} characters` : !val.trim() ? 'Name is required' : '');
  };

  const handleEmailChange = (e) => {
    const val = e.target.value;
    setFormData({ ...formData, email: val });
    if (!val) { setEmailError(''); return; }
    if (val.length > EMAIL_MAX) { setEmailError(`Email must not exceed ${EMAIL_MAX} characters`); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) { setEmailError('Enter a valid email address'); return; }
    setEmailError('');
  };

  const handlePhoneChange = (e) => {
    const val = e.target.value;
    setFormData({ ...formData, phone: val });
    if (!val) { setPhoneError(''); return; }
    if (val.length > PHONE_MAX) { setPhoneError(`Phone must not exceed ${PHONE_MAX} characters`); return; }
    setPhoneError(validatePhone(val));
  };

  const handleAddressChange = (e) => {
    const val = e.target.value;
    setFormData({ ...formData, address: val });
    setAddressError(val.length > ADDRESS_MAX ? `Address must not exceed ${ADDRESS_MAX} characters` : '');
  };

  const handleContactChange = (e) => {
    const val = e.target.value;
    setFormData({ ...formData, contactPerson: val });
    setContactError(val.length > CONTACT_MAX ? `Contact person must not exceed ${CONTACT_MAX} characters` : '');
  };

  const canSubmit = () => {
    if (!formData.name.trim()) return false;
    if (nameError || emailError || phoneError || addressError || contactError) return false;
    return true;
  };

  const clearErrors = () => {
    setNameError(''); setEmailError(''); setPhoneError('');
    setAddressError(''); setContactError('');
  };

  /* ── submit handlers ── */
  const handleCreateSubmit = async () => {
    setError(''); setSuccess('');
    if (!canSubmit()) return;
    setProcessing(true);
    try {
      await inventoryApiService.createSupplier(token, formData);
      setSuccess('Supplier created successfully!');
      setShowCreateModal(false);
      resetForm();
      fetchSuppliers();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleEditSubmit = async () => {
    setError(''); setSuccess('');
    if (!canSubmit()) return;
    setProcessing(true);
    try {
      await inventoryApiService.updateSupplier(token, selectedSupplier.id, formData);
      setSuccess('Supplier updated successfully!');
      setShowEditModal(false);
      setSelectedSupplier(null);
      resetForm();
      fetchSuppliers();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async () => {
    setError(''); setSuccess(''); setProcessing(true);
    try {
      await inventoryApiService.deleteSupplier(token, selectedSupplier.id);
      setSuccess('Supplier deleted successfully!');
      setShowDeleteModal(false);
      setSelectedSupplier(null);
      fetchSuppliers();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const openEditModal = (supplier) => {
    setSelectedSupplier(supplier);
    setFormData({
      name:          supplier.name          || '',
      email:         supplier.email         || '',
      phone:         supplier.phone         || '',
      address:       supplier.address       || '',
      contactPerson: supplier.contactPerson || ''
    });
    clearErrors();
    setShowEditModal(true);
  };

  const resetForm = () => {
    setFormData({ name: '', email: '', phone: '', address: '', contactPerson: '' });
    clearErrors();
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setShowEditModal(false);
    setShowDeleteModal(false);
    setSelectedSupplier(null);
    resetForm();
  };



  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader className="w-12 h-12 text-primary-600 animate-spin mx-auto" />
          <p className="mt-4 text-gray-600">Loading suppliers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Supplier Management</h1>
          <p className="text-gray-600 mt-1">Manage your suppliers and their information</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowCreateModal(true); }}
          className="flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2.5 rounded-xl hover:bg-green-700 active:scale-95 transition-all text-sm font-semibold shadow-sm touch-manipulation"
        >
          <Plus className="w-4 h-4" /> Add Supplier
        </button>
      </div>

      {/* Alerts */}
      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl flex items-center justify-between gap-2 text-sm">
          <span>{success}</span>
          <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center justify-between gap-2 text-sm">
          <span>{error}</span>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Search */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 w-4 h-4" />
          <input
            type="text"
            placeholder="Search by name, email, or contact person…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
          />
        </div>
        <p className="mt-2.5 text-xs text-gray-400">
          Showing {filteredSuppliers.length} of {suppliers.length} suppliers
        </p>
      </div>

      {/* Suppliers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSuppliers.length === 0 ? (
          <div className="col-span-full bg-white rounded-xl border border-gray-200 p-12 text-center">
            <Building2 className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400 text-sm">No suppliers found</p>
          </div>
        ) : (
          filteredSuppliers.map((supplier) => (
            <div key={supplier.id} className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5 text-indigo-600" />
                  </div>
                  <h3 className="font-semibold text-gray-800 text-sm">{supplier.name}</h3>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEditModal(supplier)}
                    className="p-1.5 text-indigo-500 hover:bg-indigo-50 rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => { setSelectedSupplier(supplier); setShowDeleteModal(true); }}
                    className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-gray-500">
                {supplier.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 shrink-0 text-gray-400" />
                    <span className="truncate">{supplier.email}</span>
                  </div>
                )}
                {supplier.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 shrink-0 text-gray-400" />
                    <span>{supplier.phone}</span>
                  </div>
                )}
                {supplier.address && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-gray-400" />
                    <span className="truncate">{supplier.address}</span>
                  </div>
                )}
                {supplier.contactPerson && (
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 shrink-0 text-gray-400" />
                    <span className="truncate">{supplier.contactPerson}</span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* ── Create Modal ── */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[92vh]">

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
              <div>
                <h2 className="text-base font-bold text-gray-800">Add New Supplier</h2>
                <p className="text-xs text-gray-400 mt-0.5">Fill in the supplier details below</p>
              </div>
              <button onClick={closeModal} disabled={processing}
                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto flex-1 px-5 py-4">
              <div className="space-y-3">
                <Field label="Supplier Name" icon={Building2} required error={nameError}>
                  <SInput
                    type="text"
                    value={formData.name}
                    onChange={handleNameChange}
                    placeholder="e.g. Safintra Rwanda"
                    disabled={processing}
                    maxLength={NAME_MAX + 5}
                    className={nameError ? 'border-red-300 focus:ring-red-300' : ''}
                  />
                  <CharCount current={formData.name.length} max={NAME_MAX} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Email" icon={Mail} error={emailError}>
                    <SInput
                      type="email"
                      value={formData.email}
                      onChange={handleEmailChange}
                      placeholder="supplier@example.com"
                      disabled={processing}
                      maxLength={EMAIL_MAX + 5}
                      className={emailError ? 'border-red-300 focus:ring-red-300' : ''}
                    />
                    <CharCount current={formData.email.length} max={EMAIL_MAX} />
                  </Field>
                  <Field label="Phone" icon={Phone} error={phoneError}>
                    <SInput
                      type="tel"
                      value={formData.phone}
                      onChange={handlePhoneChange}
                      placeholder="+250 7XX XXX XXX"
                      disabled={processing}
                      maxLength={PHONE_MAX + 2}
                      className={phoneError ? 'border-red-300 focus:ring-red-300' : ''}
                    />
                    <CharCount current={formData.phone.length} max={PHONE_MAX} />
                  </Field>
                </div>
                <Field label="Address" icon={MapPin} error={addressError}>
                  <SInput
                    type="text"
                    value={formData.address}
                    onChange={handleAddressChange}
                    placeholder="e.g. KG 123 St, Kigali"
                    disabled={processing}
                    maxLength={ADDRESS_MAX + 5}
                    className={addressError ? 'border-red-300 focus:ring-red-300' : ''}
                  />
                  <CharCount current={formData.address.length} max={ADDRESS_MAX} />
                </Field>
                <Field label="Contact Person" icon={User} error={contactError}>
                  <SInput
                    type="text"
                    value={formData.contactPerson}
                    onChange={handleContactChange}
                    placeholder="Full name"
                    disabled={processing}
                    maxLength={CONTACT_MAX + 5}
                    className={contactError ? 'border-red-300 focus:ring-red-300' : ''}
                  />
                  <CharCount current={formData.contactPerson.length} max={CONTACT_MAX} />
                </Field>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-gray-100 shrink-0">
              {error && <p className="text-xs text-red-500 mb-3 text-center">{error}</p>}
              <div className="flex gap-2">
                <button onClick={closeModal} disabled={processing}
                  className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium">
                  Cancel
                </button>
                <button
                  onClick={handleCreateSubmit}
                  disabled={processing || !canSubmit()}
                  className="flex-1 py-2.5 text-sm bg-green-600 text-white rounded-xl hover:bg-green-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  {processing
                    ? <><Loader className="w-4 h-4 animate-spin" />Creating…</>
                    : <><Plus className="w-4 h-4" />Create Supplier</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Edit Modal ── */}
      {showEditModal && selectedSupplier && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[92vh]">

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
              <div>
                <h2 className="text-base font-bold text-gray-800">Edit Supplier</h2>
                <p className="text-xs text-gray-400 mt-0.5">{selectedSupplier.name}</p>
              </div>
              <button onClick={closeModal} disabled={processing}
                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto flex-1 px-5 py-4">
              <div className="space-y-3">
                <Field label="Supplier Name" icon={Building2} required error={nameError}>
                  <SInput
                    type="text"
                    value={formData.name}
                    onChange={handleNameChange}
                    placeholder="e.g. Safintra Rwanda"
                    disabled={processing}
                    maxLength={NAME_MAX + 5}
                    className={nameError ? 'border-red-300 focus:ring-red-300' : ''}
                  />
                  <CharCount current={formData.name.length} max={NAME_MAX} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Email" icon={Mail} error={emailError}>
                    <SInput
                      type="email"
                      value={formData.email}
                      onChange={handleEmailChange}
                      placeholder="supplier@example.com"
                      disabled={processing}
                      maxLength={EMAIL_MAX + 5}
                      className={emailError ? 'border-red-300 focus:ring-red-300' : ''}
                    />
                    <CharCount current={formData.email.length} max={EMAIL_MAX} />
                  </Field>
                  <Field label="Phone" icon={Phone} error={phoneError}>
                    <SInput
                      type="tel"
                      value={formData.phone}
                      onChange={handlePhoneChange}
                      placeholder="+250 7XX XXX XXX"
                      disabled={processing}
                      maxLength={PHONE_MAX + 2}
                      className={phoneError ? 'border-red-300 focus:ring-red-300' : ''}
                    />
                    <CharCount current={formData.phone.length} max={PHONE_MAX} />
                  </Field>
                </div>
                <Field label="Address" icon={MapPin} error={addressError}>
                  <SInput
                    type="text"
                    value={formData.address}
                    onChange={handleAddressChange}
                    placeholder="e.g. KG 123 St, Kigali"
                    disabled={processing}
                    maxLength={ADDRESS_MAX + 5}
                    className={addressError ? 'border-red-300 focus:ring-red-300' : ''}
                  />
                  <CharCount current={formData.address.length} max={ADDRESS_MAX} />
                </Field>
                <Field label="Contact Person" icon={User} error={contactError}>
                  <SInput
                    type="text"
                    value={formData.contactPerson}
                    onChange={handleContactChange}
                    placeholder="Full name"
                    disabled={processing}
                    maxLength={CONTACT_MAX + 5}
                    className={contactError ? 'border-red-300 focus:ring-red-300' : ''}
                  />
                  <CharCount current={formData.contactPerson.length} max={CONTACT_MAX} />
                </Field>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-gray-100 shrink-0">
              {error && <p className="text-xs text-red-500 mb-3 text-center">{error}</p>}
              <div className="flex gap-2">
                <button onClick={closeModal} disabled={processing}
                  className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium">
                  Cancel
                </button>
                <button
                  onClick={handleEditSubmit}
                  disabled={processing || !canSubmit()}
                  className="flex-1 py-2.5 text-sm bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  {processing
                    ? <><Loader className="w-4 h-4 animate-spin" />Updating…</>
                    : 'Update Supplier'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Modal ── */}
      {showDeleteModal && selectedSupplier && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <div className="text-center mb-5">
              <div className="w-14 h-14 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-6 h-6 text-red-500" />
              </div>
              <h2 className="text-base font-bold text-gray-800 mb-2">Delete Supplier?</h2>
              <p className="text-sm text-gray-500">
                <span className="font-semibold text-gray-800">{selectedSupplier.name}</span> will be
                permanently removed. This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={closeModal} disabled={processing}
                className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium">
                Cancel
              </button>
              <button onClick={handleDelete} disabled={processing}
                className="flex-1 py-2.5 text-sm bg-red-600 text-white rounded-xl hover:bg-red-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2">
                {processing
                  ? <><Loader className="w-4 h-4 animate-spin" />Deleting…</>
                  : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupplierManagement;