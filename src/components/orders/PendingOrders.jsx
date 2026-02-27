import React, { useState, useEffect } from 'react';
import {
  Clock, DollarSign, X, Loader, CheckCircle, AlertCircle,
  Eye, Edit, Download, User, Calendar, Plus, Trash2, ChevronDown,
  Package, Hash, Ruler, Layers
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import html2pdf from 'html2pdf.js';

/* ═══════════════════════════════════════════
   CONSTANTS
═══════════════════════════════════════════ */
const MAX_NOTES    = 200;
const MAX_SHAPE    = 50;
const MAX_COLOR    = 30;
const MAX_PRICE    = 999999999;
const MAX_LENGTH   = 100;
const MAX_QTY      = 999999;

/* ═══════════════════════════════════════════
   SHARED UI HELPERS  (same style as CreateSale)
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
    hasError ? 'border-red-300 focus:ring-red-300' : 'border-gray-200 focus:ring-amber-400'
  }`;

const SectionLabel = ({ children }) => (
  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{children}</p>
);

/* ── Compact info row for the View modal ── */
const InfoRow = ({ label, value }) => (
  <div className="flex items-center justify-between py-1.5 border-b border-gray-100 last:border-0">
    <span className="text-xs text-gray-400 font-medium">{label}</span>
    <span className="text-xs font-semibold text-gray-700">{value ?? '—'}</span>
  </div>
);

/* ── Modal wrapper ── */
const Modal = ({ onClose, children, wide = false }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
       style={{ backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)' }}>
    <div
      className={`bg-white rounded-2xl shadow-2xl flex flex-col ${
        wide ? 'w-full max-w-xl' : 'w-full max-w-md'
      }`}
      style={{ maxHeight: '90vh' }}
    >
      {children}
    </div>
  </div>
);

const ModalHeader = ({ title, subtitle, onClose, accentClass = 'from-amber-500 to-orange-400' }) => (
  <div className={`bg-gradient-to-r ${accentClass} rounded-t-2xl px-5 py-4 flex items-start justify-between flex-shrink-0`}>
    <div>
      <h2 className="text-base font-bold text-white leading-tight">{title}</h2>
      {subtitle && <p className="text-xs text-white/80 mt-0.5">{subtitle}</p>}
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

const BtnPrimary = ({ children, onClick, type = 'button', disabled, loading, colorClass = 'bg-amber-500 hover:bg-amber-600' }) => (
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

/* ═══════════════════════════════════════════
   VIEW MODAL
═══════════════════════════════════════════ */
const ViewModal = ({ order, onClose, onDownload, downloading }) => (
  <Modal onClose={onClose}>
    <ModalHeader
      title={order.orderNumber}
      subtitle={`Customer: ${order.customerName}`}
      onClose={onClose}
      accentClass="from-amber-500 to-orange-400"
    />
    <ModalBody>

      {/* Quick summary cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 text-center">
          <p className="text-xs text-amber-600 font-medium mb-1">Total Pieces</p>
          <p className="text-2xl font-bold text-amber-700">{order.totalPieces}</p>
        </div>
        <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
          <p className="text-xs text-green-600 font-medium mb-1">Total Amount</p>
          <p className="text-lg font-bold text-green-700">{order.totalAmount?.toLocaleString()} <span className="text-xs">RWF</span></p>
        </div>
      </div>

      {/* Order info */}
      <div>
        <SectionLabel>Order Info</SectionLabel>
        <div className="bg-gray-50 rounded-xl p-3">
          <InfoRow label="Status"     value={<span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full text-xs font-semibold">Pending</span>} />
          <InfoRow label="Order Date" value={new Date(order.orderDate).toLocaleDateString()} />
          <InfoRow label="Created By" value={order.createdBy} />
          {order.createdAt && <InfoRow label="Created At" value={new Date(order.createdAt).toLocaleString()} />}
        </div>
      </div>

      {/* Specs */}
      <div>
        <SectionLabel>Product Specifications</SectionLabel>
        <div className="bg-gray-50 rounded-xl p-3">
          <InfoRow label="Color"  value={order.color} />
          <InfoRow label="Type"   value={order.type} />
          <InfoRow label="Width"  value={`${order.width} cm`} />
          <InfoRow label="BG"     value={order.bg} />
          {order.shape && <InfoRow label="Shape" value={order.shape} />}
          {order.pricePerUnit && <InfoRow label="Price/Unit" value={`${Number(order.pricePerUnit).toLocaleString()} RWF`} />}
        </div>
      </div>

      {/* Items */}
      {order.items?.length > 0 && (
        <div>
          <SectionLabel>Order Items ({order.items.length})</SectionLabel>
          <div className="space-y-1.5">
            {order.items.map((item, i) => (
              <div key={i} className="flex items-center justify-between bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">
                <span className="text-xs text-gray-600">
                  <span className="font-semibold text-gray-800">{item.lengthPerSheet}m</span> × {item.quantity} sheets
                </span>
                <span className="text-xs font-bold text-amber-600">{item.totalMeters}m total</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Notes */}
      {order.notes && (
        <div>
          <SectionLabel>Notes</SectionLabel>
          <p className="text-xs text-gray-600 bg-yellow-50 border border-yellow-100 rounded-xl p-3 whitespace-pre-wrap">{order.notes}</p>
        </div>
      )}
    </ModalBody>
    <ModalFooter>
      <BtnSecondary onClick={onClose}>Close</BtnSecondary>
      <BtnPrimary
        onClick={() => onDownload(order)}
        loading={downloading}
        colorClass="bg-green-600 hover:bg-green-700"
      >
        <Download className="w-4 h-4" /> Download PDF
      </BtnPrimary>
    </ModalFooter>
  </Modal>
);

/* ═══════════════════════════════════════════
   EDIT MODAL
═══════════════════════════════════════════ */
const EditModal = ({ order, onClose, onSave, processing }) => {
  const [data, setData] = useState({
    color:        order.color        || '',
    type:         order.type         || 'Risse',
    width:        order.width        || 90,
    bg:           order.bg           || 28,
    shape:        order.shape        || '',
    pricePerUnit: order.pricePerUnit?.toString() || '',
    notes:        order.notes        || '',
    items:        order.items        || [],
  });

  const [itemForm, setItemForm] = useState({ lengthPerSheet: '', quantity: '' });

  /* ── field-level errors ── */
  const [errors, setErrors]         = useState({});
  const [itemFormErr, setItemFormErr] = useState({});
  const [touched, setTouched]       = useState({});

  /* ── validators ── */
  const validate = (field, value) => {
    if (field === 'color') {
      if (!value.trim())            return 'Color is required';
      if (value.length > MAX_COLOR) return `Max ${MAX_COLOR} characters`;
    }
    if (field === 'pricePerUnit') {
      const n = parseFloat(value);
      if (!value)           return 'Price is required';
      if (isNaN(n) || n < 0) return 'Must be 0 or more';
      if (n > MAX_PRICE)    return `Max ${MAX_PRICE.toLocaleString()} RWF`;
    }
    if (field === 'shape' && value.length > MAX_SHAPE)
      return `Max ${MAX_SHAPE} characters`;
    if (field === 'notes' && value.length > MAX_NOTES)
      return `Max ${MAX_NOTES} characters`;
    return '';
  };

  const set = (field, value) => {
    // Hard-stop text fields at max
    if (field === 'color'  && value.length > MAX_COLOR)  return;
    if (field === 'shape'  && value.length > MAX_SHAPE)  return;
    if (field === 'notes'  && value.length > MAX_NOTES)  return;
    setData(p => ({ ...p, [field]: value }));
    if (touched[field]) setErrors(p => ({ ...p, [field]: validate(field, value) }));
  };

  const blur = (field) => {
    setTouched(p => ({ ...p, [field]: true }));
    setErrors(p => ({ ...p, [field]: validate(field, data[field]) }));
  };

  /* ── item form validators ── */
  const validateItemField = (field, value) => {
    const n = parseFloat(value);
    if (field === 'lengthPerSheet') {
      if (!value)             return 'Required';
      if (isNaN(n) || n <= 0) return 'Must be > 0';
      if (n > MAX_LENGTH)     return `Max ${MAX_LENGTH}m`;
    }
    if (field === 'quantity') {
      if (!value)                  return 'Required';
      if (isNaN(n) || n < 1)       return 'Min 1';
      if (!Number.isInteger(n))    return 'Whole number';
      if (n > MAX_QTY)             return `Max ${MAX_QTY.toLocaleString()}`;
    }
    return '';
  };

  const updateItemForm = (field, value) => {
    // Hard-stop numeric overflows
    const n = parseFloat(value);
    if (field === 'lengthPerSheet' && value !== '' && !isNaN(n) && n > MAX_LENGTH) return;
    if (field === 'quantity'       && value !== '' && !isNaN(n) && n > MAX_QTY)    return;
    setItemForm(p => ({ ...p, [field]: value }));
    setItemFormErr(p => ({ ...p, [field]: validateItemField(field, value) }));
  };

  const addItem = () => {
    const lErr = validateItemField('lengthPerSheet', itemForm.lengthPerSheet);
    const qErr = validateItemField('quantity',       itemForm.quantity);
    setItemFormErr({ lengthPerSheet: lErr, quantity: qErr });
    if (lErr || qErr) return;

    setData(p => ({
      ...p,
      items: [...p.items, {
        lengthPerSheet: parseFloat(itemForm.lengthPerSheet),
        quantity:       parseInt(itemForm.quantity, 10),
      }],
    }));
    setItemForm({ lengthPerSheet: '', quantity: '' });
    setItemFormErr({});
  };

  const removeItem = (idx) =>
    setData(p => ({ ...p, items: p.items.filter((_, i) => i !== idx) }));

  /* ── totals ── */
  const totalPieces = data.items.reduce((s, i) => s + i.quantity, 0);
  const totalMeters = data.items.reduce((s, i) => s + i.lengthPerSheet * i.quantity, 0);
  const totalAmount = data.pricePerUnit ? totalPieces * parseFloat(data.pricePerUnit) : 0;

  /* ── submit ── */
  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {
      color:        validate('color',        data.color),
      pricePerUnit: validate('pricePerUnit', data.pricePerUnit),
      shape:        validate('shape',        data.shape),
      notes:        validate('notes',        data.notes),
    };
    setErrors(newErrors);
    setTouched({ color: true, pricePerUnit: true, shape: true, notes: true });
    if (Object.values(newErrors).some(Boolean)) return;
    if (data.items.length === 0) {
      setErrors(p => ({ ...p, items: 'Please add at least one item' }));
      return;
    }
    onSave(data);
  };

  return (
    <Modal onClose={onClose} wide>
      <ModalHeader
        title={`Edit Order`}
        subtitle={order.orderNumber}
        onClose={onClose}
        accentClass="from-blue-600 to-blue-500"
      />
      <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0">
        <ModalBody>

          {/* ── Specifications ── */}
          <div>
            <SectionLabel>Product Specifications</SectionLabel>
            <div className="grid grid-cols-2 gap-3">

              {/* Color */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-gray-500">Color <span className="text-red-400">*</span></label>
                  <CharCount current={data.color.length} max={MAX_COLOR} />
                </div>
                <input
                  type="text"
                  value={data.color}
                  onChange={e => set('color', e.target.value)}
                  onBlur={() => blur('color')}
                  className={inputCls(!!errors.color)}
                  placeholder="e.g. Aluzinc"
                  disabled={processing}
                />
                <FieldError msg={errors.color} />
              </div>

              {/* Type */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Type <span className="text-red-400">*</span></label>
                <div className="relative">
                  <select value={data.type} onChange={e => set('type', e.target.value)}
                    className={`${inputCls(false)} appearance-none pr-7`} disabled={processing}>
                    <option value="Risse">Risse</option>
                    <option value="Matt">Matt</option>
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* Width */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Width <span className="text-red-400">*</span></label>
                <div className="relative">
                  <select value={data.width} onChange={e => set('width', parseInt(e.target.value))}
                    className={`${inputCls(false)} appearance-none pr-7`} disabled={processing}>
                    <option value={90}>90 cm</option>
                    <option value={110}>110 cm</option>
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* BG */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">BG <span className="text-red-400">*</span></label>
                <div className="relative">
                  <select value={data.bg} onChange={e => set('bg', parseInt(e.target.value))}
                    className={`${inputCls(false)} appearance-none pr-7`} disabled={processing}>
                    <option value={28}>28</option>
                    <option value={30}>30</option>
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* Shape */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-gray-500">Shape</label>
                  <CharCount current={data.shape.length} max={MAX_SHAPE} />
                </div>
                <input
                  type="text"
                  value={data.shape}
                  onChange={e => set('shape', e.target.value)}
                  onBlur={() => blur('shape')}
                  className={inputCls(!!errors.shape)}
                  placeholder="e.g. Flat"
                  disabled={processing}
                />
                <FieldError msg={errors.shape} />
              </div>

              {/* Price per unit */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Price/Unit (RWF) <span className="text-red-400">*</span>
                </label>
                <input
                  type="number"
                  value={data.pricePerUnit}
                  onChange={e => {
                    const v = e.target.value;
                    if (v !== '' && parseFloat(v) > MAX_PRICE) return;
                    set('pricePerUnit', v);
                  }}
                  onBlur={() => blur('pricePerUnit')}
                  className={inputCls(!!errors.pricePerUnit)}
                  placeholder="0"
                  min="0"
                  disabled={processing}
                />
                <FieldError msg={errors.pricePerUnit} />
              </div>
            </div>
          </div>

          {/* ── Order Items ── */}
          <div>
            <SectionLabel>Order Items</SectionLabel>

            {/* Add item row */}
            <div className="grid grid-cols-5 gap-2 mb-3">
              <div className="col-span-2">
                <input
                  type="number"
                  step="0.01"
                  value={itemForm.lengthPerSheet}
                  onChange={e => updateItemForm('lengthPerSheet', e.target.value)}
                  className={inputCls(!!itemFormErr.lengthPerSheet)}
                  placeholder="Length (m)"
                  disabled={processing}
                />
                <FieldError msg={itemFormErr.lengthPerSheet} />
              </div>
              <div className="col-span-2">
                <input
                  type="number"
                  value={itemForm.quantity}
                  onChange={e => updateItemForm('quantity', e.target.value)}
                  className={inputCls(!!itemFormErr.quantity)}
                  placeholder="Qty (sheets)"
                  disabled={processing}
                />
                <FieldError msg={itemFormErr.quantity} />
              </div>
              <div className="col-span-1">
                <button
                  type="button"
                  onClick={addItem}
                  disabled={processing}
                  className="w-full h-9 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Items list */}
            {errors.items && !data.items.length && (
              <FieldError msg={errors.items} />
            )}
            {data.items.length > 0 ? (
              <div className="space-y-1.5">
                {data.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-gray-400 font-mono">#{idx + 1}</span>
                      <span>
                        <span className="font-semibold text-gray-800">{item.lengthPerSheet}m</span>
                        <span className="text-gray-400 mx-1">×</span>
                        <span className="font-semibold text-gray-800">{item.quantity}</span>
                        <span className="text-gray-400 ml-1">sheets</span>
                      </span>
                      <span className="text-amber-600 font-bold">
                        = {(item.lengthPerSheet * item.quantity).toFixed(2)}m
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      disabled={processing}
                      className="p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 text-xs text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                No items yet — add one above
              </div>
            )}

            {/* Live totals */}
            {data.items.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  { label: 'Pieces',  value: totalPieces.toLocaleString() },
                  { label: 'Meters',  value: `${totalMeters.toFixed(2)}m` },
                  { label: 'Amount',  value: `${totalAmount.toLocaleString()} RWF` },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-blue-50 border border-blue-100 rounded-lg p-2 text-center">
                    <p className="text-xs text-blue-500">{label}</p>
                    <p className="text-sm font-bold text-blue-700">{value}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Notes ── */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <SectionLabel>Notes</SectionLabel>
              <CharCount current={data.notes.length} max={MAX_NOTES} />
            </div>
            <textarea
              value={data.notes}
              onChange={e => set('notes', e.target.value)}
              onBlur={() => blur('notes')}
              className={`${inputCls(!!errors.notes)} resize-none`}
              rows="2"
              placeholder="Optional notes…"
              maxLength={MAX_NOTES}
              disabled={processing}
            />
            <FieldError msg={errors.notes} />
          </div>

        </ModalBody>
        <ModalFooter>
          <BtnSecondary onClick={onClose} disabled={processing}>Cancel</BtnSecondary>
          <BtnPrimary
            type="submit"
            loading={processing}
            colorClass="bg-blue-600 hover:bg-blue-700"
          >
            <CheckCircle className="w-4 h-4" /> Save Changes
          </BtnPrimary>
        </ModalFooter>
      </form>
    </Modal>
  );
};

/* ═══════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════ */
const PendingOrders = ({ onOrderPaid }) => {
  const { token } = useAuth();
  const [orders,      setOrders]      = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [success,     setSuccess]     = useState('');
  const [processing,  setProcessing]  = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [selectedOrder,     setSelectedOrder]     = useState(null);
  const [showViewModal,     setShowViewModal]     = useState(false);
  const [showPaymentModal,  setShowPaymentModal]  = useState(false);
  const [showEditModal,     setShowEditModal]     = useState(false);

  const [paymentData, setPaymentData] = useState({
    paymentMethod: 'CASH',
    notes: '',
  });
  const [paymentNotesErr, setPaymentNotesErr] = useState('');

  useEffect(() => { fetchPendingOrders(); }, []);

  const fetchPendingOrders = async () => {
    setLoading(true);
    try {
      const data = await orderApiService.getPendingOrders(token);
      setOrders(data);
    } catch (err) {
      setError('Failed to fetch pending orders: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ── PDF download (unchanged logic) ── */
  const downloadOrderPDF = async (order) => {
    setDownloading(true);
    try {
      const content = `
        <div style="font-family: Arial, sans-serif; padding: 30px; max-width: 800px; margin: 0 auto;">
          <div style="border-bottom: 3px solid #f59e0b; padding-bottom: 15px; margin-bottom: 20px;">
            <h1 style="color: #1f2937; margin: 0; font-size: 24px;">ORDER DETAILS</h1>
            <p style="color: #6b7280; margin: 5px 0 0 0; font-size: 12px;">TD Metal Sheet Industries</p>
          </div>
          <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
            <h2 style="margin: 0; font-size: 18px; color: #92400e;">${order.orderNumber}</h2>
            <p style="margin: 4px 0 0 0; color: #374151; font-size: 13px;">👤 ${order.customerName} &nbsp;|&nbsp; 📅 ${new Date(order.orderDate).toLocaleDateString()}</p>
          </div>
          <div style="background: #f9fafb; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="margin: 0 0 12px 0; font-size: 14px;">Specifications</h3>
            <p style="font-size: 13px; color: #374151;">Color: <b>${order.color}</b> &nbsp;|&nbsp; Type: <b>${order.type}</b> &nbsp;|&nbsp; Width: <b>${order.width}cm</b> &nbsp;|&nbsp; BG: <b>${order.bg}</b></p>
          </div>
          ${order.items?.length ? `
          <div style="background: #f9fafb; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="margin: 0 0 12px 0; font-size: 14px;">Items</h3>
            ${order.items.map(i => `<p style="font-size:13px;margin:4px 0;">${i.lengthPerSheet}m × ${i.quantity} sheets = ${i.totalMeters}m</p>`).join('')}
          </div>` : ''}
          <div style="background:#d1fae5;padding:15px;border-radius:8px;margin-bottom:20px;display:flex;gap:40px;">
            <div><p style="margin:0;font-size:12px;color:#065f46;">Total Pieces</p><p style="margin:6px 0 0;font-size:24px;font-weight:bold;color:#059669;">${order.totalPieces}</p></div>
            <div><p style="margin:0;font-size:12px;color:#065f46;">Total Amount</p><p style="margin:6px 0 0;font-size:24px;font-weight:bold;color:#059669;">${order.totalAmount?.toLocaleString()} RWF</p></div>
          </div>
          ${order.notes ? `<div style="background:#fef3c7;padding:15px;border-radius:8px;"><h3 style="margin:0 0 8px;font-size:14px;">Notes</h3><p style="margin:0;font-size:12px;">${order.notes}</p></div>` : ''}
        </div>`;
      const el = document.createElement('div');
      el.innerHTML = content;
      await html2pdf().set({
        margin: [8,8,8,8],
        filename: `Order_${order.orderNumber}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      }).from(el).save();
    } catch (err) {
      console.error('PDF error:', err);
    } finally {
      setDownloading(false);
    }
  };

  /* ── Mark as paid ── */
  const handleMarkAsPaid = async (e) => {
    e.preventDefault();
    const notesErr = (paymentData.notes || '').length > MAX_NOTES ? `Max ${MAX_NOTES} characters` : '';
    setPaymentNotesErr(notesErr);
    if (notesErr) return;

    setProcessing(true);
    setError('');
    try {
      await orderApiService.markAsPaid(token, selectedOrder.id, {
        paymentType:       'FULL_PAYMENT',
        paymentMethod:     paymentData.paymentMethod,
        initialAmountPaid: selectedOrder.totalAmount,
        notes:             paymentData.notes || null,
      });
      setSuccess('Order marked as paid successfully!');
      setShowPaymentModal(false);
      fetchPendingOrders();
      if (onOrderPaid) onOrderPaid();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  /* ── Edit save ── */
  const handleEditSave = async (editedData) => {
    setProcessing(true);
    setError('');
    try {
      await orderApiService.editPendingOrder(token, selectedOrder.id, editedData);
      setSuccess('Order updated successfully!');
      setShowEditModal(false);
      fetchPendingOrders();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-10 h-10 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* ── Alerts ── */}
      {success && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded-xl flex items-start gap-2 text-sm">
          <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-green-600" />
          {success}
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-2 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* ── Orders grid ── */}
      {orders.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <Clock className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No pending orders</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orders.map((order) => (
            <div key={order.id}
              className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">

              {/* Card header */}
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-bold text-gray-800 text-sm">{order.orderNumber}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">{order.customerName}</p>
                </div>
                <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-semibold">
                  Pending
                </span>
              </div>

              {/* Key stats */}
              <div className="grid grid-cols-2 gap-2 mb-3">
                <div className="bg-gray-50 rounded-lg p-2 text-center">
                  <p className="text-xs text-gray-400">Pieces</p>
                  <p className="text-base font-bold text-gray-800">{order.totalPieces}</p>
                </div>
                <div className="bg-green-50 rounded-lg p-2 text-center">
                  <p className="text-xs text-gray-400">Total</p>
                  <p className="text-sm font-bold text-green-600">{order.totalAmount?.toLocaleString()} RWF</p>
                </div>
              </div>

              {/* Spec pill */}
              <p className="text-xs text-gray-500 mb-3">
                {order.color} · {order.type} · {order.width}cm
              </p>


              {/* Actions */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => { setSelectedOrder(order); setShowViewModal(true); }}
                  className="flex items-center justify-center gap-1 px-2 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors text-xs font-medium"
                >
                  <Eye className="w-3.5 h-3.5" /> View
                </button>
                <button
                  onClick={() => { setSelectedOrder(order); setShowEditModal(true); }}
                  className="flex items-center justify-center gap-1 px-2 py-2 border border-blue-200 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors text-xs font-medium"
                >
                  <Edit className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  onClick={() => {
                    setSelectedOrder(order);
                    setPaymentData({ paymentMethod: 'CASH', notes: '' });
                    setPaymentNotesErr('');
                    setShowPaymentModal(true);
                  }}
                  className="flex items-center justify-center gap-1 px-2 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-xs font-medium"
                >
                  <DollarSign className="w-3.5 h-3.5" /> Pay
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ══════════════════════════════════
          VIEW MODAL
      ══════════════════════════════════ */}
      {showViewModal && selectedOrder && (
        <ViewModal
          order={selectedOrder}
          onClose={() => setShowViewModal(false)}
          onDownload={downloadOrderPDF}
          downloading={downloading}
        />
      )}

      {/* ══════════════════════════════════
          EDIT MODAL
      ══════════════════════════════════ */}
      {showEditModal && selectedOrder && (
        <EditModal
          order={selectedOrder}
          onClose={() => setShowEditModal(false)}
          onSave={handleEditSave}
          processing={processing}
        />
      )}

      {/* ══════════════════════════════════
          PAYMENT MODAL
      ══════════════════════════════════ */}
      {showPaymentModal && selectedOrder && (
        <Modal onClose={() => setShowPaymentModal(false)}>
          <ModalHeader
            title="Confirm Payment"
            subtitle={`${selectedOrder.orderNumber} · ${selectedOrder.customerName}`}
            onClose={() => setShowPaymentModal(false)}
            accentClass="from-green-600 to-emerald-500"
          />
          <form onSubmit={handleMarkAsPaid} noValidate>
            <ModalBody>

              {/* Amount summary — read-only */}
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-green-600 font-medium">Amount to Collect</p>
                  <p className="text-2xl font-bold text-green-700">
                    {selectedOrder.totalAmount?.toLocaleString()} <span className="text-sm font-medium">RWF</span>
                  </p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>

              {/* Payment method */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                  Payment Method <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <select
                    value={paymentData.paymentMethod}
                    onChange={e => setPaymentData(p => ({ ...p, paymentMethod: e.target.value }))}
                    className={`${inputCls(false)} appearance-none pr-7`}
                    disabled={processing}
                  >
                    <option value="CASH">Cash</option>
                    <option value="MOMO">Mobile Money</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="CHEQUE">Cheque</option>
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* Notes */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Notes</label>
                  <CharCount current={(paymentData.notes || '').length} max={MAX_NOTES} />
                </div>
                <textarea
                  value={paymentData.notes}
                  onChange={e => {
                    const v = e.target.value.slice(0, MAX_NOTES);
                    setPaymentData(p => ({ ...p, notes: v }));
                    setPaymentNotesErr('');
                  }}
                  className={`${inputCls(!!paymentNotesErr)} resize-none`}
                  rows="2"
                  placeholder="Optional payment notes…"
                  maxLength={MAX_NOTES}
                  disabled={processing}
                />
                <FieldError msg={paymentNotesErr} />
              </div>

            </ModalBody>
            <ModalFooter>
              <BtnSecondary onClick={() => setShowPaymentModal(false)} disabled={processing}>
                Cancel
              </BtnSecondary>
              <BtnPrimary type="submit" loading={processing} colorClass="bg-green-600 hover:bg-green-700">
                <CheckCircle className="w-4 h-4" /> Confirm Payment
              </BtnPrimary>
            </ModalFooter>
          </form>
        </Modal>
      )}

    </div>
  );
};

export default PendingOrders;