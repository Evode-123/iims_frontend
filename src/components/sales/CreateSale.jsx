import React, { useState } from 'react';
import {
  ShoppingBag, Plus, Trash2, X, Loader, AlertCircle, CheckCircle, ChevronDown
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import CustomerSelector from '../orders/CustomerSelector';

/* ═══════════════════════════════════════════════
   CONSTANTS
═══════════════════════════════════════════════ */
const MAX_QUANTITY = 999999;
const MAX_PRICE    = 999999999;
const MAX_NOTES    = 200;

const PAYMENT_METHODS = [
  { value: 'CASH',          label: 'Cash' },
  { value: 'MOMO',          label: 'Mobile Money' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'CHEQUE',        label: 'Cheque' },
];

/* ═══════════════════════════════════════════════
   SHARED UI HELPERS  (same style as other modals)
═══════════════════════════════════════════════ */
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
    hasError ? 'border-red-300 focus:ring-red-300' : 'border-gray-200 focus:ring-green-400'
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
  <div className="bg-gradient-to-r from-green-600 to-emerald-500 rounded-t-2xl px-5 py-4 flex items-start justify-between flex-shrink-0">
    <div className="flex items-center gap-3">
      <div className="p-1.5 bg-white/20 rounded-lg">
        <ShoppingBag className="w-4 h-4 text-white" />
      </div>
      <div>
        <h2 className="text-base font-bold text-white leading-tight">Create New Sale</h2>
        <p className="text-xs text-white/75 mt-0.5">Fill in the details to create a sale</p>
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

/* ═══════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════ */
const CreateSale = ({ onSaleCreated, onCancel }) => {
  const { token } = useAuth();

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [debtSummary,      setDebtSummary]      = useState(null);
  const [error,            setError]            = useState('');
  const [success,          setSuccess]          = useState('');
  const [processing,       setProcessing]       = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [notes,         setNotes]         = useState('');
  const [items,         setItems]         = useState([{ quantity: '', pricePerUnit: '' }]);
  const [itemErrors,    setItemErrors]    = useState([{}]);

  /* ── computed ── */
  const totalAmount = items.reduce((sum, item) => {
    return sum + (parseFloat(item.quantity) || 0) * (parseFloat(item.pricePerUnit) || 0);
  }, 0);

  const totalSheets = items.reduce((s, i) => s + (parseInt(i.quantity) || 0), 0);

  /* ── item handlers ── */
  const validateItemField = (field, value) => {
    const n = parseFloat(value);
    if (field === 'quantity') {
      if (!value) return '';
      if (isNaN(n) || n < 1)    return 'Must be at least 1';
      if (!Number.isInteger(n)) return 'Must be a whole number';
      if (n > MAX_QUANTITY)     return `Max ${MAX_QUANTITY.toLocaleString()} sheets`;
    }
    if (field === 'pricePerUnit') {
      if (!value) return '';
      if (isNaN(n) || n < 0) return 'Must be 0 or more';
      if (n > MAX_PRICE)     return `Max ${MAX_PRICE.toLocaleString()} RWF`;
    }
    return '';
  };

  const addItem = () => {
    setItems(p => [...p, { quantity: '', pricePerUnit: '' }]);
    setItemErrors(p => [...p, {}]);
  };

  const removeItem = (idx) => {
    if (items.length === 1) return;
    setItems(p => p.filter((_, i) => i !== idx));
    setItemErrors(p => p.filter((_, i) => i !== idx));
  };

  const updateItem = (idx, field, raw) => {
    setItems(p => p.map((item, i) => i === idx ? { ...item, [field]: raw } : item));
    setItemErrors(p => p.map((errs, i) =>
      i === idx ? { ...errs, [field]: validateItemField(field, raw) } : errs
    ));
  };

  /* ── submit ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const newItemErrors = items.map(item => ({
      quantity:     item.quantity     ? validateItemField('quantity', item.quantity)         : 'Quantity is required',
      pricePerUnit: item.pricePerUnit ? validateItemField('pricePerUnit', item.pricePerUnit) : 'Price is required',
    }));
    setItemErrors(newItemErrors);

    if (newItemErrors.some(e => e.quantity || e.pricePerUnit)) return;
    if (items.some(i => !i.quantity || !i.pricePerUnit)) return;
    if (!selectedCustomer)    { setError('Please select a customer first'); return; }
    if (!selectedCustomer.id) { setError('Selected customer has no valid ID. Please re-select.'); return; }
    if (totalAmount <= 0)     { setError('Total amount must be greater than 0.'); return; }

    setProcessing(true);
    try {
      const availableData = await orderApiService.getAvailableProducts(token);
      const available = availableData.products || [];

      if (available.length === 0) throw new Error('No products available in stock.');

      const saleItems = [];
      let batchIndex  = 0;

      for (const item of items) {
        let remaining = parseInt(item.quantity, 10);
        const unitPrice = parseFloat(item.pricePerUnit);

        while (remaining > 0) {
          if (batchIndex >= available.length) {
            throw new Error(`Not enough stock. Only ${available.reduce((s, b) => s + b.availableQuantity, 0)} sheets available.`);
          }
          const batch   = available[batchIndex];
          const canTake = Math.min(remaining, batch.availableQuantity);

          saleItems.push({
            roofingSheetId: batch.roofingSheetId,
            quantitySold:   canTake,
            pricePerUnit:   unitPrice,
          });

          remaining -= canTake;

          if (canTake >= batch.availableQuantity) {
            batchIndex++;
          } else {
            available[batchIndex] = { ...batch, availableQuantity: batch.availableQuantity - canTake };
          }
        }
      }

      const payload = {
        customerId:               Number(selectedCustomer.id),
        paymentType:              'FULL_PAYMENT',
        paymentMethod,
        initialAmountPaid:        totalAmount,
        accountantApprovedCredit: false,
        notes:                    notes.trim() || null,
        items:                    saleItems,
      };

      if (!payload.customerId || isNaN(payload.customerId))
        throw new Error('Customer ID is invalid. Please re-select the customer.');
      if (payload.items.find(i => !i.quantitySold || isNaN(i.quantitySold) || isNaN(i.pricePerUnit)))
        throw new Error('One or more items have invalid quantity or price.');

      console.log('📦 Sale payload:', JSON.stringify(payload, null, 2));

      const sale = await orderApiService.createSale(token, payload);
      setSuccess(`Sale ${sale.saleNumber} created successfully!`);
      setTimeout(() => { if (onSaleCreated) onSaleCreated(sale); }, 1800);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const canSubmit = selectedCustomer && items.some(i => i.quantity && i.pricePerUnit);

  /* ════════════════════════════════════════════
     RENDER
  ════════════════════════════════════════════ */
  return (
    <Modal onClose={onCancel}>
      <ModalHeader onClose={onCancel} />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0">
        <ModalBody>

          {/* ── Alerts ── */}
          {success && (
            <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded-xl flex items-start gap-2 text-xs">
              <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-green-600" />
              <span className="font-medium">{success}</span>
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
              onCustomerSelect={(customer, debt) => {
                setSelectedCustomer(customer);
                setDebtSummary(debt);
              }}
              selectedCustomer={selectedCustomer}
            />
            {debtSummary?.totalDebt > 0 && (
              <div className="mt-2 bg-yellow-50 border border-yellow-200 rounded-xl p-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-yellow-900">Existing Debt</p>
                  <p className="text-xs text-yellow-800">
                    {debtSummary.totalDebt.toLocaleString()} RWF
                    {debtSummary.numberOfUnpaidInvoices > 0 && ` · ${debtSummary.numberOfUnpaidInvoices} unpaid invoice(s)`}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* ── Sale Items ── */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <SectionLabel>Sale Items</SectionLabel>
              <button
                type="button"
                onClick={addItem}
                disabled={processing}
                className="flex items-center gap-1 px-2.5 py-1 bg-green-50 text-green-700 border border-green-200 rounded-lg text-xs font-semibold hover:bg-green-100 transition-colors disabled:opacity-50"
              >
                <Plus className="w-3 h-3" /> Add Row
              </button>
            </div>

            <p className="text-xs text-gray-400 mb-2">
              Stock is deducted automatically using FIFO (oldest batches first)
            </p>

            {/* Column headers */}
            <div className="grid grid-cols-12 gap-2 px-1 mb-1">
              <p className="col-span-1 text-xs font-semibold text-gray-400">#</p>
              <p className="col-span-4 text-xs font-semibold text-gray-400">Qty</p>
              <p className="col-span-4 text-xs font-semibold text-gray-400">Price/Sheet</p>
              <p className="col-span-2 text-xs font-semibold text-gray-400 text-right">Total</p>
              <p className="col-span-1" />
            </div>

            <div className="space-y-1.5">
              {items.map((item, idx) => {
                const lineTotal = (parseFloat(item.quantity) || 0) * (parseFloat(item.pricePerUnit) || 0);
                const errs = itemErrors[idx] || {};
                const hasRowError = !!(errs.quantity || errs.pricePerUnit);

                return (
                  <div
                    key={idx}
                    className={`grid grid-cols-12 gap-2 items-start p-2.5 rounded-lg transition-colors ${
                      hasRowError ? 'bg-red-50 border border-red-100' : 'bg-gray-50 border border-gray-100'
                    }`}
                  >
                    <div className="col-span-1 flex items-center h-9">
                      <span className="text-xs font-bold text-gray-400">{idx + 1}</span>
                    </div>

                    <div className="col-span-4">
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => {
                          const val = e.target.value;
                          const n   = parseInt(val);
                          if (val !== '' && !isNaN(n) && n > MAX_QUANTITY) return;
                          updateItem(idx, 'quantity', val);
                        }}
                        className={inputCls(!!errs.quantity)}
                        placeholder="Qty"
                        min="1"
                        disabled={processing}
                      />
                      <FieldError msg={errs.quantity} />
                    </div>

                    <div className="col-span-4">
                      <input
                        type="number"
                        value={item.pricePerUnit}
                        onChange={(e) => {
                          const val = e.target.value;
                          const n   = parseFloat(val);
                          if (val !== '' && !isNaN(n) && n > MAX_PRICE) return;
                          updateItem(idx, 'pricePerUnit', val);
                        }}
                        className={inputCls(!!errs.pricePerUnit)}
                        placeholder="RWF"
                        min="0"
                        disabled={processing}
                      />
                      <FieldError msg={errs.pricePerUnit} />
                    </div>

                    <div className="col-span-2 flex items-center justify-end h-9">
                      <span className="text-xs font-bold text-gray-700">
                        {lineTotal > 0 ? lineTotal.toLocaleString() : '—'}
                      </span>
                    </div>

                    <div className="col-span-1 flex items-center justify-center h-9">
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        disabled={processing || items.length === 1}
                        className="p-1 text-red-400 hover:text-red-600 hover:bg-red-100 rounded transition-colors disabled:opacity-25"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Grand total */}
            {totalAmount > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="bg-gray-50 border border-gray-100 rounded-xl p-2.5 text-center">
                  <p className="text-xs text-gray-400 font-medium mb-0.5">Total Sheets</p>
                  <p className="text-base font-bold text-gray-800">{totalSheets.toLocaleString()}</p>
                </div>
                <div className="bg-green-50 border border-green-100 rounded-xl p-2.5 text-center">
                  <p className="text-xs text-green-600 font-medium mb-0.5">Grand Total</p>
                  <p className="text-base font-bold text-green-700">{totalAmount.toLocaleString()} RWF</p>
                </div>
              </div>
            )}
          </div>

          {/* ── Payment ── */}
          <div>
            <SectionLabel>Payment</SectionLabel>
            <div className="grid grid-cols-2 gap-3">

              {/* Method */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">
                  Method <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className={`${inputCls(false)} appearance-none pr-7`}
                    disabled={processing}
                  >
                    {PAYMENT_METHODS.map(m => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* Amount — auto-filled */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Amount Paid (RWF)</label>
                <div className="w-full px-3 py-2 text-sm border border-green-200 rounded-lg bg-green-50 flex items-center justify-between">
                  <span className="font-bold text-green-700">
                    {totalAmount > 0 ? totalAmount.toLocaleString() : '—'}
                  </span>
                  {totalAmount > 0 && (
                    <span className="text-xs text-green-500 font-medium flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> Auto
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Full Payment badge */}
            <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 bg-green-50 border border-green-200 rounded-lg">
              <CheckCircle className="w-3.5 h-3.5 text-green-600" />
              <span className="text-xs font-semibold text-green-700">Full Payment</span>
            </div>
          </div>

          {/* ── Notes ── */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <SectionLabel>Notes</SectionLabel>
              <CharCount current={notes.length} max={MAX_NOTES} />
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value.slice(0, MAX_NOTES))}
              className={`${inputCls(false)} resize-none`}
              rows="2"
              placeholder="Optional notes about this sale..."
              maxLength={MAX_NOTES}
              disabled={processing}
            />
          </div>

        </ModalBody>

        <ModalFooter>
          <BtnSecondary onClick={onCancel} disabled={processing}>Cancel</BtnSecondary>
          <BtnPrimary type="submit" loading={processing} disabled={!canSubmit}>
            <ShoppingBag className="w-4 h-4" /> Create Sale
          </BtnPrimary>
        </ModalFooter>
      </form>
    </Modal>
  );
};

export default CreateSale;