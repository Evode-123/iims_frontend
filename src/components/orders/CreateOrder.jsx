import React, { useState } from 'react';
import {
  ShoppingCart, Plus, Trash2, X, Loader, AlertCircle, CheckCircle,
  Package, Download, ChevronDown
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import CustomerSelector from './CustomerSelector';

/* ─── validation constants ─── */
const COLOR_MAX  = 30;
const SHAPE_MAX  = 30;
const NOTES_MAX  = 150;
const PRICE_MAX  = 999999999;
const QTY_MAX    = 999999;
const LENGTH_MAX = 99.99;

/* ═══════════════════════════════════════════
   SHARED UI HELPERS  (same style as other modals)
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
    hasError ? 'border-red-300 focus:ring-red-300' : 'border-gray-200 focus:ring-primary-400'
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
      className="bg-white rounded-2xl shadow-2xl flex flex-col w-full max-w-lg"
      style={{ maxHeight: '92vh' }}
    >
      {children}
    </div>
  </div>
);

const ModalHeader = ({ onClose }) => (
  <div className="bg-gradient-to-r from-primary-600 to-primary-500 rounded-t-2xl px-5 py-4 flex items-start justify-between flex-shrink-0">
    <div className="flex items-center gap-3">
      <div className="p-1.5 bg-white/20 rounded-lg">
        <ShoppingCart className="w-4 h-4 text-white" />
      </div>
      <div>
        <h2 className="text-base font-bold text-white leading-tight">Create New Order</h2>
        <p className="text-xs text-white/75 mt-0.5">Fill in the details to place a new order</p>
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

const BtnPrimary = ({ children, type = 'button', onClick, disabled, loading, colorClass = 'bg-primary-600 hover:bg-primary-700' }) => (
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
   MAIN COMPONENT
═══════════════════════════════════════════ */
const CreateOrder = ({ onOrderCreated, onCancel }) => {
  const { token } = useAuth();
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [debtSummary,      setDebtSummary]      = useState(null);
  const [error,            setError]            = useState('');
  const [success,          setSuccess]          = useState('');
  const [processing,       setProcessing]       = useState(false);
  const [stockCheck,       setStockCheck]       = useState(null);
  const [createdOrder,     setCreatedOrder]     = useState(null);

  const [orderData, setOrderData] = useState({
    customerId: '', color: '', type: 'Risse', width: 90, bg: 28,
    shape: '', pricePerUnit: '', notes: '', items: [],
  });

  const [itemForm, setItemForm] = useState({ lengthPerSheet: '', quantity: '' });

  const [colorError,   setColorError]   = useState('');
  const [shapeError,   setShapeError]   = useState('');
  const [priceError,   setPriceError]   = useState('');
  const [notesError,   setNotesError]   = useState('');
  const [itemLenError, setItemLenError] = useState('');
  const [itemQtyError, setItemQtyError] = useState('');

  /* ── field handlers ── */
  const handleColorChange = (e) => {
    const val = e.target.value;
    if (val.length > COLOR_MAX) return;
    setOrderData(p => ({ ...p, color: val }));
    setColorError(!val.trim() ? 'Color is required' : '');
  };

  const handleShapeChange = (e) => {
    const val = e.target.value;
    if (val.length > SHAPE_MAX) return;
    setOrderData(p => ({ ...p, shape: val }));
    setShapeError('');
  };

  const handlePriceChange = (e) => {
    const val = e.target.value;
    setOrderData(p => ({ ...p, pricePerUnit: val }));
    if (!val)               { setPriceError('Price is required'); return; }
    const n = parseFloat(val);
    if (isNaN(n) || n < 0)  { setPriceError('Must be 0 or more'); return; }
    if (n > PRICE_MAX)      { setPriceError(`Max ${PRICE_MAX.toLocaleString()} RWF`); return; }
    setPriceError('');
  };

  const handleNotesChange = (e) => {
    const val = e.target.value;
    if (val.length > NOTES_MAX) return;
    setOrderData(p => ({ ...p, notes: val }));
    setNotesError('');
  };

  const handleItemLengthChange = (e) => {
    const val = e.target.value;
    setItemForm(p => ({ ...p, lengthPerSheet: val }));
    if (!val) { setItemLenError(''); return; }
    const n = parseFloat(val);
    if (isNaN(n) || n <= 0) { setItemLenError('Must be > 0'); return; }
    if (n > LENGTH_MAX)     { setItemLenError(`Max ${LENGTH_MAX}m`); return; }
    setItemLenError('');
  };

  const handleItemQtyChange = (e) => {
    const val = e.target.value.replace(/\D/g, '');
    setItemForm(p => ({ ...p, quantity: val }));
    if (!val) { setItemQtyError(''); return; }
    const n = parseInt(val);
    if (n < 1)       { setItemQtyError('Min 1'); return; }
    if (n > QTY_MAX) { setItemQtyError(`Max ${QTY_MAX.toLocaleString()}`); return; }
    setItemQtyError('');
  };

  const handleCustomerSelect = (customer, debt) => {
    setSelectedCustomer(customer);
    setDebtSummary(debt);
    setOrderData(p => ({ ...p, customerId: customer?.id || '' }));
    setError('');
  };

  const addItem = () => {
    if (!itemForm.lengthPerSheet || !itemForm.quantity) {
      setError('Please fill in both length and quantity'); return;
    }
    if (itemLenError || itemQtyError) {
      setError('Please fix item errors before adding'); return;
    }
    setOrderData(p => ({
      ...p,
      items: [...p.items, {
        lengthPerSheet: parseFloat(itemForm.lengthPerSheet),
        quantity: parseInt(itemForm.quantity),
      }],
    }));
    setItemForm({ lengthPerSheet: '', quantity: '' });
    setItemLenError(''); setItemQtyError(''); setError('');
  };

  const removeItem = (index) =>
    setOrderData(p => ({ ...p, items: p.items.filter((_, i) => i !== index) }));

  const checkStock = async () => {
    if (!orderData.color || !orderData.type || orderData.items.length === 0) {
      setError('Please fill in color, type, and add at least one item'); return;
    }
    try {
      const totalMeters = orderData.items.reduce((s, i) => s + i.lengthPerSheet * i.quantity, 0);
      const result = await orderApiService.checkStock(token, {
        color: orderData.color, type: orderData.type,
        width: orderData.width, bg: orderData.bg, metersRequired: totalMeters,
      });
      setStockCheck(result);
      if (result.available) { setSuccess(result.message); setTimeout(() => setSuccess(''), 3000); }
      else setError(result.message);
    } catch (err) { setError('Failed to check stock: ' + err.message); }
  };

  const calculateTotals = () => {
    const totalPieces = orderData.items.reduce((s, i) => s + i.quantity, 0);
    const totalMeters = orderData.items.reduce((s, i) => s + i.lengthPerSheet * i.quantity, 0);
    const totalAmount = orderData.pricePerUnit ? totalPieces * parseFloat(orderData.pricePerUnit) : 0;
    return { totalPieces, totalMeters, totalAmount };
  };

  const canSubmit = () =>
    selectedCustomer &&
    orderData.items.length > 0 &&
    stockCheck?.available &&
    orderData.color.trim() && !colorError &&
    orderData.pricePerUnit && !priceError &&
    !shapeError && !notesError;

  const downloadOrderPDF = (order) => {
    const totals = calculateTotals();
    const txt = `ORDER RECEIPT\n=================================\n\nOrder Number: ${order.orderNumber}\nDate: ${new Date(order.orderDate).toLocaleString()}\n\nCustomer: ${order.customerName}\nPhone: ${order.customerPhone || 'N/A'}\n\nSpecifications:\nColor: ${order.color} | Type: ${order.type} | Width: ${order.width}cm | BG: ${order.bg}${order.shape ? `\nShape: ${order.shape}` : ''}\n\nItems:\n${order.items.map((it, i) => `${i+1}. ${it.lengthPerSheet}m x ${it.quantity} sheets = ${it.totalMeters}m`).join('\n')}\n\nSummary:\nTotal Pieces: ${totals.totalPieces}\nTotal Meters: ${totals.totalMeters.toFixed(2)}m\nPrice/Unit: ${parseFloat(orderData.pricePerUnit).toLocaleString()} RWF\nTotal Amount: ${totals.totalAmount.toLocaleString()} RWF\n\nStatus: ${order.status}${order.notes ? `\nNotes: ${order.notes}` : ''}\n\n=================================\nThank you for your order!`;
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(new Blob([txt], { type: 'text/plain' })),
      download: `Order_${order.orderNumber}_Receipt.txt`,
    });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess(''); setProcessing(true);
    try {
      if (!selectedCustomer)            throw new Error('Please select a customer first');
      if (orderData.items.length === 0) throw new Error('Please add at least one item');
      if (!stockCheck?.available)       throw new Error('Please check stock availability first');
      if (colorError || priceError || shapeError || notesError)
                                        throw new Error('Please fix all validation errors first');
      const order = await orderApiService.createOrder(token, orderData);
      setCreatedOrder(order);
    } catch (err) { setError(err.message); }
    finally { setProcessing(false); }
  };

  const totals = calculateTotals();

  /* ════════════════════ SUCCESS VIEW ════════════════════ */
  if (createdOrder) {
    return (
      <Modal onClose={onCancel}>
        <ModalHeader onClose={onCancel} />
        <ModalBody>

          <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-green-900">Order Created Successfully!</p>
              <p className="text-xs text-green-700 mt-0.5">
                <strong>{createdOrder.orderNumber}</strong> is now pending payment.
              </p>
            </div>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
              <p className="text-xs text-blue-600 font-medium mb-1">Pieces</p>
              <p className="text-sm font-bold text-blue-700">{totals.totalPieces}</p>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
              <p className="text-xs text-blue-600 font-medium mb-1">Meters</p>
              <p className="text-sm font-bold text-blue-700">{totals.totalMeters.toFixed(2)}m</p>
            </div>
            <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
              <p className="text-xs text-green-600 font-medium mb-1">Amount</p>
              <p className="text-sm font-bold text-green-700">{totals.totalAmount.toLocaleString()} RWF</p>
            </div>
          </div>

          {/* Order details */}
          <div>
            <SectionLabel>Order Details</SectionLabel>
            <div className="bg-gray-50 rounded-xl p-3">
              {[
                { label: 'Order #',  value: createdOrder.orderNumber },
                { label: 'Customer', value: createdOrder.customerName },
                { label: 'Status',   value: <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full text-xs font-semibold">Pending</span> },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between py-1.5 border-b border-gray-100 last:border-0">
                  <span className="text-xs text-gray-400 font-medium">{label}</span>
                  <span className="text-xs font-semibold text-gray-700">{value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
            <p className="text-xs text-blue-700">
              <strong>Next Step:</strong> Download the receipt to show the customer, then mark as paid in Pending Orders.
            </p>
          </div>

        </ModalBody>
        <ModalFooter>
          <BtnSecondary onClick={() => downloadOrderPDF(createdOrder)}>
            <Download className="w-4 h-4 inline mr-1" /> Receipt
          </BtnSecondary>
          <BtnPrimary onClick={() => onOrderCreated(createdOrder)}>
            <CheckCircle className="w-4 h-4" /> Go to Pending
          </BtnPrimary>
        </ModalFooter>
      </Modal>
    );
  }

  /* ════════════════════ MAIN FORM ════════════════════ */
  return (
    <Modal onClose={onCancel}>
      <ModalHeader onClose={onCancel} />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0">
        <ModalBody>

          {/* Alerts */}
          {success && (
            <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded-xl flex items-start gap-2 text-xs">
              <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-green-600" /> {success}
            </div>
          )}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-2 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span className="flex-1">{error}</span>
              <button type="button" onClick={() => setError('')}><X className="w-3.5 h-3.5" /></button>
            </div>
          )}

          {/* ── Customer ── */}
          <div>
            <SectionLabel>Customer</SectionLabel>
            <CustomerSelector
              onCustomerSelect={handleCustomerSelect}
              selectedCustomer={selectedCustomer}
            />
            {debtSummary?.totalDebt > 0 && (
              <div className="mt-2 bg-yellow-50 border border-yellow-200 rounded-xl p-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-yellow-900">Existing Debt</p>
                  <p className="text-xs text-yellow-800">
                    {debtSummary.totalDebt.toLocaleString()} RWF · {debtSummary.numberOfUnpaidInvoices} unpaid invoices
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* ── Specifications ── */}
          <div>
            <SectionLabel>Product Specifications</SectionLabel>
            <div className="grid grid-cols-2 gap-3">

              {/* Color */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-gray-500">Color <span className="text-red-400">*</span></label>
                  <CharCount current={orderData.color.length} max={COLOR_MAX} />
                </div>
                <input
                  type="text"
                  value={orderData.color}
                  onChange={handleColorChange}
                  className={inputCls(!!colorError)}
                  placeholder="e.g. Aluzinc"
                  disabled={processing}
                />
                <FieldError msg={colorError} />
              </div>

              {/* Type */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Type <span className="text-red-400">*</span></label>
                <div className="relative">
                  <select value={orderData.type} onChange={e => setOrderData(p => ({ ...p, type: e.target.value }))}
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
                  <select value={orderData.width} onChange={e => setOrderData(p => ({ ...p, width: parseInt(e.target.value) }))}
                    className={`${inputCls(false)} appearance-none pr-7`} disabled={processing}>
                    <option value={90}>90 cm</option>
                    <option value={110}>110 cm</option>
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* BG */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">BG (Gauge) <span className="text-red-400">*</span></label>
                <div className="relative">
                  <select value={orderData.bg} onChange={e => setOrderData(p => ({ ...p, bg: parseInt(e.target.value) }))}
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
                  <CharCount current={orderData.shape.length} max={SHAPE_MAX} />
                </div>
                <input
                  type="text"
                  value={orderData.shape}
                  onChange={handleShapeChange}
                  className={inputCls(!!shapeError)}
                  placeholder="e.g. Flat"
                  disabled={processing}
                />
                <FieldError msg={shapeError} />
              </div>

              {/* Price */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Price/Unit (RWF) <span className="text-red-400">*</span>
                </label>
                <input
                  type="number"
                  value={orderData.pricePerUnit}
                  onChange={handlePriceChange}
                  className={inputCls(!!priceError)}
                  placeholder="0"
                  min="0"
                  disabled={processing}
                />
                <FieldError msg={priceError} />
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
                  type="number" step="0.01"
                  value={itemForm.lengthPerSheet}
                  onChange={handleItemLengthChange}
                  className={inputCls(!!itemLenError)}
                  placeholder="Length (m)"
                  disabled={processing}
                />
                <FieldError msg={itemLenError} />
              </div>
              <div className="col-span-2">
                <input
                  type="number"
                  value={itemForm.quantity}
                  onChange={handleItemQtyChange}
                  className={inputCls(!!itemQtyError)}
                  placeholder="Qty (sheets)"
                  disabled={processing}
                />
                <FieldError msg={itemQtyError} />
              </div>
              <div>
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
            {orderData.items.length > 0 ? (
              <div className="space-y-1.5">
                {orderData.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-gray-400 font-mono">#{idx + 1}</span>
                      <span>
                        <span className="font-semibold text-gray-800">{item.lengthPerSheet}m</span>
                        <span className="text-gray-400 mx-1">x</span>
                        <span className="font-semibold text-gray-800">{item.quantity}</span>
                        <span className="text-gray-400 ml-1">sheets</span>
                      </span>
                      <span className="text-blue-600 font-bold">
                        = {(item.lengthPerSheet * item.quantity).toFixed(2)}m
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      disabled={processing}
                      className="p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {/* Live totals */}
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {[
                    { label: 'Pieces', value: totals.totalPieces.toLocaleString() },
                    { label: 'Meters', value: `${totals.totalMeters.toFixed(2)}m` },
                    { label: 'Amount', value: `${totals.totalAmount.toLocaleString()} RWF` },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-blue-50 border border-blue-100 rounded-lg p-2 text-center">
                      <p className="text-xs text-blue-500">{label}</p>
                      <p className="text-sm font-bold text-blue-700">{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-4 text-xs text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                No items yet — add one above
              </div>
            )}
          </div>

          {/* ── Stock Check ── */}
          {orderData.items.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <SectionLabel>Stock Availability</SectionLabel>
                <button
                  type="button"
                  onClick={checkStock}
                  disabled={processing}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 text-white text-xs font-semibold rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
                >
                  <Package className="w-3.5 h-3.5" /> Check Stock
                </button>
              </div>
              {stockCheck && (
                <div className={`p-3 rounded-xl border ${
                  stockCheck.available ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                }`}>
                  <p className={`text-xs font-semibold ${stockCheck.available ? 'text-green-800' : 'text-red-700'}`}>
                    {stockCheck.message}
                  </p>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Required: {stockCheck.totalMetersRequired}m · Available: {stockCheck.totalMetersAvailable}m
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── Notes ── */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <SectionLabel>Notes</SectionLabel>
              <CharCount current={orderData.notes.length} max={NOTES_MAX} />
            </div>
            <textarea
              value={orderData.notes}
              onChange={handleNotesChange}
              className={`${inputCls(!!notesError)} resize-none`}
              rows="2"
              placeholder="Optional notes..."
              disabled={processing}
            />
            <FieldError msg={notesError} />
          </div>

        </ModalBody>

        <ModalFooter>
          <BtnSecondary onClick={onCancel} disabled={processing}>Cancel</BtnSecondary>
          <BtnPrimary type="submit" loading={processing} disabled={!canSubmit()}>
            <ShoppingCart className="w-4 h-4" /> Create Order
          </BtnPrimary>
        </ModalFooter>
      </form>
    </Modal>
  );
};

export default CreateOrder;