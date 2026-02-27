import React, { useState, useEffect } from 'react';
import { 
  Package, Plus, Trash2, Search, Filter, X, Loader, 
  Eye, User as UserIcon, ChevronRight, Truck, Hash, 
  Phone, FileText, StickyNote, Layers, Ruler, Gauge
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import inventoryApiService from '../../services/inventoryApiService';
import { VALID_WIDTHS, VALID_BG, STANDARD_COIL_LENGTH } from '../../utils/constants';

const DRIVER_NAME_MAX = 70;
const INVOICE_MAX = 20;
const COLOR_MAX = 20;
const NOTES_MAX = 150;
const CAR_PLATE_REGEX = /^[A-Z]{3}\d{3}[A-Z]$/; /* e.g. RAD234G */

/* ─── tiny stepper component ─── */
const Step = ({ number, label, active, done }) => (
  <div className="flex items-center gap-2">
    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300
      ${done ? 'bg-emerald-500 text-white' : active ? 'bg-green-600 text-white ring-4 ring-green-100' : 'bg-gray-100 text-gray-400'}`}>
      {done ? '✓' : number}
    </div>
    <span className={`text-xs font-semibold hidden sm:block ${active ? 'text-green-700' : done ? 'text-emerald-600' : 'text-gray-400'}`}>
      {label}
    </span>
  </div>
);

const Divider = () => <div className="flex-1 h-px bg-gray-200 mx-1" />;

/* ─── field wrapper ─── */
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

/* ─── character counter helper (renders below the input) ─── */
const CharCount = ({ current, max }) => {
  const near = current >= max * 0.85;
  const over = current > max;
  return (
    <span className={`text-xs text-right block mt-0.5 ${over ? 'text-red-500 font-semibold' : near ? 'text-amber-500' : 'text-gray-300'}`}>
      {current}/{max}
    </span>
  );
};

/* ─── styled input ─── */
const Input = ({ className = '', ...props }) => (
  <input
    className={`w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white
      focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent
      disabled:bg-gray-50 disabled:text-gray-400 placeholder-gray-300 transition-all ${className}`}
    {...props}
  />
);

const Select = ({ children, className = '', ...props }) => (
  <select
    className={`w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white
      focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent
      disabled:bg-gray-50 disabled:text-gray-400 appearance-none transition-all ${className}`}
    {...props}
  >
    {children}
  </select>
);

const StockEntryManagement = () => {
  const { token } = useAuth();
  const [entries, setEntries] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [filteredEntries, setFilteredEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('ALL');
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [processing, setProcessing] = useState(false);

  /* wizard step: 0 = delivery info, 1 = coils */
  const [step, setStep] = useState(0);
  const [phoneError, setPhoneError] = useState('');
  const [driverNameError, setDriverNameError] = useState('');
  const [carPlateError, setCarPlateError] = useState('');
  const [invoiceError, setInvoiceError] = useState('');
  const [notesError, setNotesError] = useState('');
  const [coilColorError, setCoilColorError] = useState('');

  const [formData, setFormData] = useState({
    supplierId: '',
    deliveryDate: '',
    driverName: '',
    driverPhone: '',
    carPlateNo: '',
    invoiceNumber: '',
    notes: '',
    coils: []
  });

  const [coilForm, setCoilForm] = useState({
    color: '',
    width: 90,
    length: STANDARD_COIL_LENGTH,
    type: 'Risse',
    bg: 28,
    notes: ''
  });

  useEffect(() => { fetchData(); }, []);
  useEffect(() => { applyFilters(); }, [searchTerm, supplierFilter, entries]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [entriesData, suppliersData] = await Promise.all([
        inventoryApiService.getAllStockEntries(token),
        inventoryApiService.getAllSuppliers(token)
      ]);
      setEntries(entriesData);
      setSuppliers(suppliersData);
      setFilteredEntries(entriesData);
    } catch (err) {
      setError('Failed to fetch data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let result = [...entries];
    if (searchTerm) {
      result = result.filter(e =>
        e.entryNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.supplierName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.invoiceNumber?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (supplierFilter !== 'ALL') {
      result = result.filter(e => e.supplierId === parseInt(supplierFilter));
    }
    setFilteredEntries(result);
  };

  /* ── phone validation ── */
  const validatePhone = (value) => {
    if (!value) return '';
    if (!/^07\d{8}$/.test(value)) return 'Phone must be 10 digits and start with 07';
    return '';
  };

  const handlePhoneChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
    setFormData({ ...formData, driverPhone: val });
    setPhoneError(validatePhone(val));
  };

  /* ── driver name validation ── */
  const handleDriverNameChange = (e) => {
    const val = e.target.value;
    setFormData({ ...formData, driverName: val });
    setDriverNameError(val.length > DRIVER_NAME_MAX ? `Name must not exceed ${DRIVER_NAME_MAX} characters` : '');
  };

  /* ── car plate validation — auto-uppercase, format: 3 letters + 3 digits + 1 letter ── */
  const handleCarPlateChange = (e) => {
    const raw = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
    setFormData({ ...formData, carPlateNo: raw });
    if (!raw) { setCarPlateError(''); return; }
    setCarPlateError(CAR_PLATE_REGEX.test(raw) ? '' : 'Format: 3 letters + 3 digits + 1 letter (e.g. RAD234G)');
  };

  /* ── invoice number validation ── */
  const handleInvoiceChange = (e) => {
    const val = e.target.value;
    setFormData({ ...formData, invoiceNumber: val });
    setInvoiceError(val.length > INVOICE_MAX ? `Invoice must not exceed ${INVOICE_MAX} characters` : '');
  };

  /* ── notes validation ── */
  const handleNotesChange = (e) => {
    const val = e.target.value;
    setFormData({ ...formData, notes: val });
    if (val.length > NOTES_MAX) {
      setNotesError(`Notes must not exceed ${NOTES_MAX} characters`);
    } else {
      setNotesError('');
    }
  };

  /* ── step 1 validation ── */
  const canProceedToStep2 = () => {
    if (!formData.supplierId) return false;
    if (formData.driverPhone && validatePhone(formData.driverPhone)) return false;
    if (formData.driverName && formData.driverName.length > DRIVER_NAME_MAX) return false;
    if (formData.carPlateNo && !CAR_PLATE_REGEX.test(formData.carPlateNo)) return false;
    if (formData.invoiceNumber && formData.invoiceNumber.length > INVOICE_MAX) return false;
    if (formData.notes && formData.notes.length > NOTES_MAX) return false;
    return true;
  };

  const addCoilToEntry = () => {
    if (!coilForm.color || !coilForm.type) {
      setError('Color and Type are required for each coil');
      return;
    }
    if (coilForm.color.length > COLOR_MAX) {
      setCoilColorError(`Color must not exceed ${COLOR_MAX} characters`);
      return;
    }
    setFormData({ ...formData, coils: [...formData.coils, { ...coilForm }] });
    setCoilForm({ color: coilForm.color, width: coilForm.width, length: STANDARD_COIL_LENGTH, type: coilForm.type, bg: coilForm.bg, notes: '' });
    setCoilColorError('');
    setError('');
  };

  const removeCoilFromEntry = (index) => {
    setFormData({ ...formData, coils: formData.coils.filter((_, i) => i !== index) });
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (formData.coils.length === 0) { setError('Add at least one coil'); return; }
    setProcessing(true);
    try {
      const submitData = {
        ...formData,
        deliveryDate: formData.deliveryDate ? new Date(formData.deliveryDate).toISOString() : null
      };
      await inventoryApiService.createStockEntry(token, submitData);
      setSuccess(`Stock entry created with ${formData.coils.length} coil(s)!`);
      setShowCreateModal(false);
      resetForm();
      fetchData();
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
      await inventoryApiService.deleteStockEntry(token, selectedEntry.id);
      setSuccess('Stock entry deleted successfully!');
      setShowDeleteModal(false);
      setSelectedEntry(null);
      fetchData();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const openDetailsModal = (entry) => { setSelectedEntry(entry); setShowDetailsModal(true); };

  const resetForm = () => {
    setFormData({ supplierId: '', deliveryDate: '', driverName: '', driverPhone: '', carPlateNo: '', invoiceNumber: '', notes: '', coils: [] });
    setCoilForm({ color: '', width: 90, length: STANDARD_COIL_LENGTH, type: 'Risse', bg: 28, notes: '' });
    setStep(0);
    setPhoneError('');
    setDriverNameError('');
    setCarPlateError('');
    setInvoiceError('');
    setNotesError('');
    setCoilColorError('');
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setShowDetailsModal(false);
    setShowDeleteModal(false);
    setSelectedEntry(null);
    resetForm();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader className="w-12 h-12 text-green-600 animate-spin mx-auto" />
          <p className="mt-4 text-gray-500 text-sm">Loading stock entries…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Stock Entry Management</h1>
          <p className="text-gray-500 text-sm mt-0.5">Record raw material deliveries with multiple coils</p>
        </div>
        <button
          onClick={() => { setShowCreateModal(true); setStep(0); }}
          className="flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2.5 rounded-xl hover:bg-green-700 active:scale-95 transition-all text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" /> New Stock Entry
        </button>
      </div>

      {/* ── Alerts ── */}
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

      {/* ── Filters ── */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 w-4 h-4" />
            <input
              type="text"
              placeholder="Search entries, suppliers, invoices…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 w-4 h-4 pointer-events-none" />
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent appearance-none bg-white"
            >
              <option value="ALL">All Suppliers</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>
        <p className="mt-2.5 text-xs text-gray-400">Showing {filteredEntries.length} of {entries.length} entries</p>
      </div>

      {/* ── Table (desktop) ── */}
      <div className="hidden md:block bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {['Entry Number','Supplier','Delivery Info','Coils','Date','Actions'].map(h => (
                <th key={h} className={`px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase ${h==='Actions'?'text-right':'text-left'}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredEntries.length === 0 ? (
              <tr><td colSpan="6" className="py-10 text-center text-gray-400 text-sm">No stock entries found</td></tr>
            ) : filteredEntries.map(entry => (
              <tr key={entry.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-5 py-4">
                  <div className="font-semibold text-gray-800 text-sm">{entry.entryNumber}</div>
                  {entry.invoiceNumber && <div className="text-xs text-gray-400 mt-0.5">INV: {entry.invoiceNumber}</div>}
                </td>
                <td className="px-5 py-4 text-sm text-gray-700">{entry.supplierName}</td>
                <td className="px-5 py-4 text-sm">
                  {entry.driverName && <div className="text-gray-700">{entry.driverName}</div>}
                  {entry.carPlateNo && <div className="text-xs text-gray-400">{entry.carPlateNo}</div>}
                </td>
                <td className="px-5 py-4">
                  <span className="px-2.5 py-1 bg-green-50 text-green-700 rounded-full text-xs font-semibold">
                    {entry.totalCoils} coils
                  </span>
                </td>
                <td className="px-5 py-4 text-sm text-gray-600">
                  {entry.deliveryDate ? new Date(entry.deliveryDate).toLocaleDateString() : '—'}
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => openDetailsModal(entry)} className="p-1.5 text-green-500 hover:bg-green-50 rounded-lg transition-colors" title="View">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button onClick={() => { setSelectedEntry(entry); setShowDeleteModal(true); }} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Cards (mobile) ── */}
      <div className="md:hidden space-y-3">
        {filteredEntries.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
            <Package className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400 text-sm">No stock entries found</p>
          </div>
        ) : filteredEntries.map(entry => (
          <div key={entry.id} className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-semibold text-gray-800 text-sm">{entry.entryNumber}</h3>
                <p className="text-xs text-gray-500 mt-0.5">{entry.supplierName}</p>
              </div>
              <span className="px-2.5 py-1 bg-green-50 text-green-700 rounded-full text-xs font-semibold">
                {entry.totalCoils} coils
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs mb-3">
              {entry.driverName && <div><p className="text-gray-400">Driver</p><p className="font-medium text-gray-700">{entry.driverName}</p></div>}
              {entry.carPlateNo && <div><p className="text-gray-400">Vehicle</p><p className="font-medium text-gray-700">{entry.carPlateNo}</p></div>}
              <div className="col-span-2"><p className="text-gray-400">Delivery</p><p className="font-medium text-gray-700">{entry.deliveryDate ? new Date(entry.deliveryDate).toLocaleDateString() : '—'}</p></div>
            </div>
            <div className="flex gap-2 pt-3 border-t border-gray-100">
              <button onClick={() => openDetailsModal(entry)} className="flex-1 py-1.5 text-xs text-green-600 border border-green-200 rounded-lg hover:bg-green-50 transition-colors font-medium">View Details</button>
              <button onClick={() => { setSelectedEntry(entry); setShowDeleteModal(true); }} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-red-100">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* ════════════════════════════════════
          CREATE MODAL — compact two-step
      ════════════════════════════════════ */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[92vh]">

            {/* ── Modal header (sticky) ── */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
              <div>
                <h2 className="text-base font-bold text-gray-800">New Stock Entry</h2>
                <p className="text-xs text-gray-400 mt-0.5">{step === 0 ? 'Delivery details' : `Coils added: ${formData.coils.length}`}</p>
              </div>
              <button onClick={closeModal} disabled={processing} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* ── Step indicator ── */}
            <div className="flex items-center px-5 py-3 border-b border-gray-100 shrink-0 gap-2">
              <Step number={1} label="Delivery Info" active={step === 0} done={step > 0} />
              <Divider />
              <Step number={2} label="Add Coils" active={step === 1} done={false} />
            </div>

            {/* ── Scrollable body ── */}
            <div className="overflow-y-auto flex-1 px-5 py-4">

              {step === 0 && (
                <div className="space-y-3">
                  {/* Supplier + Date */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <Field label="Supplier" icon={Package} required>
                        <Select
                          value={formData.supplierId}
                          onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                          required disabled={processing}
                        >
                          <option value="">Select supplier…</option>
                          {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </Select>
                      </Field>
                    </div>
                    <div className="col-span-2">
                      <Field label="Delivery Date & Time" icon={FileText}>
                        <Input
                          type="datetime-local"
                          value={formData.deliveryDate}
                          onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })}
                          disabled={processing}
                        />
                      </Field>
                    </div>
                  </div>

                  {/* Driver info */}
                  <div className="grid grid-cols-2 gap-3">
                    {/* ── Driver Name with char counter ── */}
                    <Field label="Driver Name" icon={UserIcon} required error={driverNameError}>
                      <Input
                        type="text"
                        value={formData.driverName}
                        onChange={handleDriverNameChange}
                        placeholder="Full name"
                        disabled={processing}
                        maxLength={DRIVER_NAME_MAX + 10}
                        className={driverNameError ? 'border-red-300 focus:ring-red-300' : ''}
                      />
                      <CharCount current={formData.driverName.length} max={DRIVER_NAME_MAX} />
                    </Field>

                    <Field label="Driver Phone" icon={Phone} error={phoneError}>
                      <Input
                        type="tel"
                        value={formData.driverPhone}
                        onChange={handlePhoneChange}
                        placeholder="07XXXXXXXX"
                        maxLength={10}
                        disabled={processing}
                        className={phoneError ? 'border-red-300 focus:ring-red-300' : ''}
                      />
                    </Field>
                    <Field label="Car Plate No" icon={Truck} error={carPlateError}>
                      <Input
                        type="text"
                        value={formData.carPlateNo}
                        onChange={handleCarPlateChange}
                        placeholder="RAD234G"
                        maxLength={7}
                        disabled={processing}
                        className={carPlateError ? 'border-red-300 focus:ring-red-300' : ''}
                      />
                      {!carPlateError && (
                        <span className="text-[10px] text-gray-300 mt-0.5 block">3 letters + 3 digits + 1 letter</span>
                      )}
                    </Field>
                    <Field label="Invoice Number" icon={Hash} error={invoiceError}>
                      <Input
                        type="text"
                        value={formData.invoiceNumber}
                        onChange={handleInvoiceChange}
                        placeholder="INV-XXXX"
                        maxLength={INVOICE_MAX + 5}
                        disabled={processing}
                        className={invoiceError ? 'border-red-300 focus:ring-red-300' : ''}
                      />
                      <CharCount current={formData.invoiceNumber.length} max={INVOICE_MAX} />
                    </Field>
                  </div>

                  {/* ── Notes with char counter ── */}
                  <Field label="Notes" icon={StickyNote} error={notesError}>
                    <textarea
                      value={formData.notes}
                      onChange={handleNotesChange}
                      rows={2}
                      placeholder="Optional notes about this delivery…"
                      disabled={processing}
                      maxLength={NOTES_MAX + 10}
                      className={`w-full px-3 py-2 text-sm border rounded-lg resize-none
                        focus:outline-none focus:ring-2 focus:border-transparent
                        disabled:bg-gray-50 placeholder-gray-300 transition-all
                        ${notesError
                          ? 'border-red-300 focus:ring-red-300'
                          : 'border-gray-200 focus:ring-green-400'}`}
                    />
                    <CharCount current={formData.notes.length} max={NOTES_MAX} />
                  </Field>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  {/* Add coil form */}
                  <div className="bg-green-50 border border-green-100 rounded-xl p-4 space-y-3">
                    <p className="text-xs font-semibold text-green-600 uppercase tracking-wide">New Coil</p>

                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Color" icon={Layers} required error={coilColorError}>
                        <Input
                          type="text"
                          value={coilForm.color}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCoilForm({ ...coilForm, color: val });
                            setCoilColorError(val.length > COLOR_MAX ? `Color must not exceed ${COLOR_MAX} characters` : '');
                          }}
                          placeholder="e.g. Aluzinc"
                          maxLength={COLOR_MAX + 5}
                          disabled={processing}
                          className={coilColorError ? 'border-red-300 focus:ring-red-300' : ''}
                        />
                        <CharCount current={coilForm.color.length} max={COLOR_MAX} />
                      </Field>
                      <Field label="Type" required>
                        <Select
                          value={coilForm.type}
                          onChange={(e) => setCoilForm({ ...coilForm, type: e.target.value })}
                          disabled={processing}
                        >
                          <option value="Risse">Risse</option>
                          <option value="Matt">Matt</option>
                        </Select>
                      </Field>
                      <Field label="Width (cm)" icon={Ruler} required>
                        <Select
                          value={coilForm.width}
                          onChange={(e) => setCoilForm({ ...coilForm, width: parseInt(e.target.value) })}
                          disabled={processing}
                        >
                          {VALID_WIDTHS.map(w => <option key={w} value={w}>{w} cm</option>)}
                        </Select>
                      </Field>
                      <Field label="BG (Gauge)" icon={Gauge} required>
                        <Select
                          value={coilForm.bg}
                          onChange={(e) => setCoilForm({ ...coilForm, bg: parseInt(e.target.value) })}
                          disabled={processing}
                        >
                          {VALID_BG.map(b => <option key={b} value={b}>{b}</option>)}
                        </Select>
                      </Field>
                    </div>

                    <div className="flex items-center gap-3 bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-500">
                      <span className="font-medium">Length:</span>
                      <span className="text-green-600 font-semibold">{STANDARD_COIL_LENGTH} m</span>
                      <span className="text-gray-300">· standard</span>
                    </div>

                    <Field label="Coil Notes" icon={StickyNote}>
                      <Input
                        type="text"
                        value={coilForm.notes}
                        onChange={(e) => setCoilForm({ ...coilForm, notes: e.target.value })}
                        placeholder="Optional notes for this coil"
                        disabled={processing}
                      />
                    </Field>

                    <button
                      type="button"
                      onClick={addCoilToEntry}
                      disabled={processing}
                      className="w-full py-2 bg-green-600 text-white text-sm font-semibold rounded-lg
                        hover:bg-green-700 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" /> Add Coil
                    </button>
                  </div>

                  {/* Coil list */}
                  {formData.coils.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Added Coils</p>
                        <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-semibold">{formData.coils.length}</span>
                      </div>
                      <div className="space-y-2">
                        {formData.coils.map((coil, i) => (
                          <div key={i} className="flex items-start gap-3 bg-gray-50 border border-gray-200 rounded-xl p-3">
                            <div className="w-7 h-7 bg-green-100 text-green-600 rounded-lg flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-gray-800">{coil.color} · {coil.type}</p>
                              <p className="text-xs text-gray-400 mt-0.5">W: {coil.width}cm · BG: {coil.bg} · {coil.length}m</p>
                              {coil.notes && <p className="text-xs text-gray-500 italic mt-0.5">{coil.notes}</p>}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeCoilFromEntry(i)}
                              disabled={processing}
                              className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition-colors shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-gray-400 mt-2 text-center">Coil numbers are auto-generated on save</p>
                    </div>
                  )}

                  {formData.coils.length === 0 && (
                    <div className="text-center py-6 text-gray-300">
                      <Package className="w-10 h-10 mx-auto mb-2" />
                      <p className="text-sm">No coils added yet</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ── Footer (sticky) ── */}
            <div className="px-5 py-4 border-t border-gray-100 shrink-0">
              {error && (
                <p className="text-xs text-red-500 mb-3 text-center">{error}</p>
              )}
              <div className="flex gap-2">
                {step === 0 ? (
                  <>
                    <button onClick={closeModal} disabled={processing}
                      className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium">
                      Cancel
                    </button>
                    <button
                      onClick={() => setStep(1)}
                      disabled={!canProceedToStep2() || processing}
                      className="flex-1 py-2.5 text-sm bg-green-600 text-white rounded-xl hover:bg-green-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-1"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={() => setStep(0)} disabled={processing}
                      className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium">
                      ← Back
                    </button>
                    <button
                      onClick={handleCreateSubmit}
                      disabled={processing || formData.coils.length === 0}
                      className="flex-1 py-2.5 text-sm bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
                    >
                      {processing ? (
                        <><Loader className="w-4 h-4 animate-spin" /> Saving…</>
                      ) : (
                        `Create Entry (${formData.coils.length} coil${formData.coils.length !== 1 ? 's' : ''})`
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Details Modal ── */}
      {showDetailsModal && selectedEntry && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
              <div>
                <h2 className="text-base font-bold text-gray-800">{selectedEntry.entryNumber}</h2>
                <p className="text-xs text-gray-400">{selectedEntry.supplierName}</p>
              </div>
              <button onClick={closeModal} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400"><X className="w-4 h-4" /></button>
            </div>

            <div className="overflow-y-auto flex-1 px-5 py-4 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Total Coils', value: selectedEntry.totalCoils },
                  { label: 'Delivery Date', value: selectedEntry.deliveryDate ? new Date(selectedEntry.deliveryDate).toLocaleString() : '—' },
                  selectedEntry.invoiceNumber && { label: 'Invoice', value: selectedEntry.invoiceNumber },
                  selectedEntry.driverName && { label: 'Driver', value: selectedEntry.driverName },
                  selectedEntry.driverPhone && { label: 'Phone', value: selectedEntry.driverPhone },
                  selectedEntry.carPlateNo && { label: 'Plate No', value: selectedEntry.carPlateNo },
                ].filter(Boolean).map(({ label, value }) => (
                  <div key={label} className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                    <p className="text-sm font-semibold text-gray-800">{value}</p>
                  </div>
                ))}
              </div>

              {selectedEntry.coils?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Coils</p>
                  <div className="space-y-2">
                    {selectedEntry.coils.map((coil, i) => (
                      <div key={i} className="flex items-start gap-3 bg-gray-50 border border-gray-200 rounded-xl p-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-semibold text-gray-800">{coil.coilNumber}</p>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                              coil.status === 'AVAILABLE' ? 'bg-emerald-100 text-emerald-700' :
                              coil.status === 'IN_USE' ? 'bg-amber-100 text-amber-700' :
                              'bg-red-100 text-red-700'
                            }`}>{coil.status}</span>
                          </div>
                          <p className="text-xs text-gray-500">{coil.color} · {coil.type} · W:{coil.width}cm · BG:{coil.bg} · {coil.remainingLength} left</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedEntry.notes && (
                <div className="bg-amber-50 border border-amber-100 rounded-xl p-3">
                  <p className="text-xs font-semibold text-amber-600 mb-1">Notes</p>
                  <p className="text-sm text-gray-700">{selectedEntry.notes}</p>
                </div>
              )}

              {selectedEntry.recordedBy && (
                <p className="text-xs text-gray-400 pt-2 border-t border-gray-100">
                  Recorded by {selectedEntry.recordedBy} · {selectedEntry.createdAt ? new Date(selectedEntry.createdAt).toLocaleString() : ''}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Modal ── */}
      {showDeleteModal && selectedEntry && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <div className="text-center mb-5">
              <div className="w-14 h-14 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-6 h-6 text-red-500" />
              </div>
              <h2 className="text-base font-bold text-gray-800 mb-2">Delete Stock Entry?</h2>
              <p className="text-sm text-gray-500">
                Entry <span className="font-semibold text-gray-800">{selectedEntry.entryNumber}</span> with{' '}
                {selectedEntry.totalCoils} coil(s) will be permanently removed.
              </p>
              {selectedEntry.totalCoils > 0 && (
                <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 mt-3">
                  ⚠ Only works if no coils have been used in production
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={closeModal} disabled={processing}
                className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium">
                Cancel
              </button>
              <button onClick={handleDelete} disabled={processing}
                className="flex-1 py-2.5 text-sm bg-red-600 text-white rounded-xl hover:bg-red-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2">
                {processing ? <><Loader className="w-4 h-4 animate-spin" />Deleting…</> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockEntryManagement;