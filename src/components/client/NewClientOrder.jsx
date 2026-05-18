import React, { useState, useEffect, useCallback } from 'react';
import {
  ShoppingCart, Package, DollarSign, Loader,
  CheckCircle, AlertCircle, X, MapPin, FileText, Phone,
  ArrowRight, Edit3, Shield, Banknote
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import clientOrderApiService from '../../services/clientOrderApiService';
import PaymentStatusModal from './PaymentStatusModal';

// ─── Constants ────────────────────────────────────────────────────────────────
const PHONE_MAX_DIGITS  = 10;
const QUANTITY_MAX      = 9999999;
const ADDRESS_MAX_WORDS = 100;
const NOTES_MAX_WORDS   = 200;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const countWords = (str) =>
  str.trim() === '' ? 0 : str.trim().split(/\s+/).length;

const wordBarColor = (used, max) => {
  const pct = used / max;
  if (pct >= 1)    return 'bg-red-500';
  if (pct >= 0.9)  return 'bg-orange-400';
  if (pct >= 0.75) return 'bg-amber-400';
  return 'bg-primary-400';
};

const wordTextColor = (used, max) => {
  const pct = used / max;
  if (pct >= 1)    return 'text-red-600 font-bold';
  if (pct >= 0.9)  return 'text-orange-500 font-semibold';
  if (pct >= 0.75) return 'text-amber-500';
  return 'text-gray-400';
};

// ─── Sub-components ───────────────────────────────────────────────────────────
const FieldError = ({ msg }) =>
  msg ? (
    <p className="mt-1.5 flex items-start gap-1.5 text-xs text-red-600 font-medium">
      <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
      {msg}
    </p>
  ) : null;

const FieldSuccess = ({ msg }) =>
  msg ? (
    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-green-600 font-medium">
      <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" />
      {msg}
    </p>
  ) : null;

const WordCounter = ({ used, max }) => {
  const remaining = max - used;
  const pct = Math.min((used / max) * 100, 100);
  return (
    <div className="mt-2 space-y-1">
      <div className="h-1 w-full bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${wordBarColor(used, max)}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className={`text-xs text-right transition-colors ${wordTextColor(used, max)}`}>
        {used >= max
          ? `Word limit reached (${max} words max)`
          : `${remaining} word${remaining !== 1 ? 's' : ''} remaining`}
      </p>
    </div>
  );
};

const StepIndicator = ({ currentStep }) => (
  <div className="flex items-center mb-6">
    <div className="flex items-center gap-2">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
        currentStep >= 1 ? 'bg-primary-600 text-white shadow-md shadow-primary-200' : 'bg-gray-200 text-gray-500'
      }`}>
        {currentStep > 1 ? <CheckCircle className="w-4 h-4" /> : '1'}
      </div>
      <span className={`text-sm font-semibold transition-colors ${currentStep >= 1 ? 'text-primary-700' : 'text-gray-400'}`}>
        Order Details
      </span>
    </div>
    <div className="flex-1 mx-3 h-0.5 rounded-full overflow-hidden bg-gray-200">
      <div className={`h-full bg-primary-500 transition-all duration-500 ${currentStep > 1 ? 'w-full' : 'w-0'}`} />
    </div>
    <div className="flex items-center gap-2">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
        currentStep >= 2 ? 'bg-primary-600 text-white shadow-md shadow-primary-200' : 'bg-gray-200 text-gray-500'
      }`}>
        2
      </div>
      <span className={`text-sm font-semibold transition-colors ${currentStep >= 2 ? 'text-primary-700' : 'text-gray-400'}`}>
        Review & Pay
      </span>
    </div>
  </div>
);

const ReviewRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-3 p-3.5 rounded-xl bg-gray-50">
    <div className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center flex-shrink-0">
      <Icon className="w-4 h-4 text-gray-500" />
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-0.5">{label}</p>
      <p className="text-sm font-semibold text-gray-800 break-words">{value}</p>
    </div>
  </div>
);

const OrderReview = ({ formData, pricePerUnit, onEdit, onConfirm, loading }) => {
  const quantity = parseInt(formData.quantity) || 0;
  const total    = quantity * pricePerUnit;

  return (
    <div style={{ animation: 'slideInRight 0.25s cubic-bezier(0.34,1.26,0.64,1)' }}>
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mb-4">
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-5 py-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary-200" />
            <p className="text-sm font-bold text-white">Review Your Order</p>
          </div>
          <p className="text-xs text-primary-200 mt-0.5">Please confirm all details before paying</p>
        </div>
        <div className="p-5 space-y-2.5">
          <ReviewRow icon={Phone}    label="Phone (MOMO)"     value={formData.phoneNumber} />
          <ReviewRow icon={Package}  label="Quantity"          value={`${quantity.toLocaleString()} sheets`} />
          <ReviewRow icon={MapPin}   label="Delivery Address"  value={formData.deliveryAddress} />
          {formData.notes && (
            <ReviewRow icon={FileText} label="Notes" value={formData.notes} />
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mb-4">
        <div className="bg-gray-50 border-b border-gray-200 px-5 py-3">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Payment Summary</p>
        </div>
        <div className="p-5 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Unit Price</span>
            <span className="font-semibold text-gray-800">{pricePerUnit.toLocaleString()} RWF</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Quantity</span>
            <span className="font-semibold text-gray-800">× {quantity.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Payment Method</span>
            <span className="font-semibold text-blue-700">Mobile Money</span>
          </div>
          <div className="border-t border-dashed border-gray-200 pt-3 flex justify-between items-center">
            <span className="font-bold text-gray-900 text-base">Total to Pay</span>
            <div className="text-right">
              <span className="font-extrabold text-2xl text-primary-700">{total.toLocaleString()}</span>
              <span className="text-sm font-semibold text-gray-500 ml-1">RWF</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-5">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 bg-amber-400 rounded-lg flex items-center justify-center flex-shrink-0">
            <Phone className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-xs font-bold text-amber-800 mb-1">Ready to pay?</p>
            <p className="text-xs text-amber-700 leading-relaxed">
              A Mobile Money prompt for <span className="font-bold">{total.toLocaleString()} RWF</span> will
              be sent to <span className="font-bold">{formData.phoneNumber}</span>. Enter your PIN to confirm.
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onEdit}
          disabled={loading}
          className="flex items-center gap-2 px-5 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50 text-sm font-semibold"
        >
          <Edit3 className="w-4 h-4" />
          Edit Order
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="flex-1 px-5 py-2.5 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-xl hover:from-primary-700 hover:to-primary-800 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm font-bold shadow-md shadow-primary-200 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
        >
          {loading
            ? <><Loader className="w-4 h-4 animate-spin" />Processing...</>
            : <><Banknote className="w-4 h-4" />Confirm & Pay Now<ArrowRight className="w-4 h-4" /></>
          }
        </button>
      </div>

      <style>{`
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(24px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const NewClientOrder = ({ setActivePage }) => {
  const { token, user } = useAuth();
  const [step, setStep]                   = useState(1);
  const [loading, setLoading]             = useState(false);
  const [checkingStock, setCheckingStock] = useState(false);
  const [error, setError]                 = useState('');
  const [pricePerUnit, setPricePerUnit]   = useState(0);
  const [stockCheck, setStockCheck]       = useState(null);
  const [touched, setTouched]             = useState({});

  const [paypackRef, setPaypackRef]             = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount]       = useState(0);
  const [paymentPhone, setPaymentPhone]         = useState('');

  const [formData, setFormData] = useState({
    phoneNumber:     user?.phone || '',
    quantity:        '',
    deliveryAddress: '',
    notes:           ''
  });

  const addressWords = countWords(formData.deliveryAddress);
  const notesWords   = countWords(formData.notes);
  const phoneDigits  = formData.phoneNumber.replace(/\D/g, '').length;

  // ── Validation ──────────────────────────────────────────────────────────────
  const validate = useCallback(() => {
    const errs = {};

    // Phone
    if (!formData.phoneNumber.trim()) {
      errs.phoneNumber = 'Phone number is required.';
    } else if (!/^\d+$/.test(formData.phoneNumber.trim())) {
      errs.phoneNumber = 'Phone number must contain digits only — no spaces, dashes, or symbols.';
    } else if (phoneDigits < 9) {
      errs.phoneNumber = `Phone number must be at least 9 digits (you've entered ${phoneDigits}).`;
    } else if (phoneDigits > PHONE_MAX_DIGITS) {
      errs.phoneNumber = `Phone number cannot exceed ${PHONE_MAX_DIGITS} digits.`;
    }

    // Quantity
    if (!formData.quantity) {
      errs.quantity = 'Quantity is required.';
    } else if (!/^\d+$/.test(formData.quantity)) {
      errs.quantity = 'Quantity must be a whole number — no decimals, letters, or symbols.';
    } else if (parseInt(formData.quantity) < 1) {
      errs.quantity = 'Quantity must be at least 1 sheet.';
    } else if (parseInt(formData.quantity) > QUANTITY_MAX) {
      errs.quantity = `Maximum ${QUANTITY_MAX.toLocaleString()} sheets per order. Contact us for bulk orders.`;
    }

    // Address
    if (!formData.deliveryAddress.trim()) {
      errs.deliveryAddress = 'Delivery address is required.';
    } else if (formData.deliveryAddress.trim().length < 10) {
      errs.deliveryAddress = 'Please enter a more complete address (at least 10 characters).';
    } else if (addressWords > ADDRESS_MAX_WORDS) {
      errs.deliveryAddress = `Address is too long. Please keep it under ${ADDRESS_MAX_WORDS} words.`;
    }

    // Notes (optional — only validate if filled)
    if (formData.notes && notesWords > NOTES_MAX_WORDS) {
      errs.notes = `Notes are too long. Please keep them under ${NOTES_MAX_WORDS} words.`;
    }

    return errs;
  }, [formData, addressWords, notesWords, phoneDigits]);

  const fieldErrors = validate();
  const hasErrors   = Object.keys(fieldErrors).length > 0;

  // ── Touch helpers ───────────────────────────────────────────────────────────
  const touch    = (field) => setTouched(prev => ({ ...prev, [field]: true }));
  const touchAll = () =>
    setTouched({ phoneNumber: true, quantity: true, deliveryAddress: true, notes: true });

  // ── Input handlers ──────────────────────────────────────────────────────────
  const handlePhoneChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, PHONE_MAX_DIGITS);
    setFormData(prev => ({ ...prev, phoneNumber: val }));
  };

  const handleQuantityChange = (e) => {
    const raw = e.target.value.replace(/[^\d]/g, '');
    if (raw === '') { setFormData(prev => ({ ...prev, quantity: '' })); return; }
    const num = parseInt(raw);
    const val = Math.min(num, QUANTITY_MAX).toString();
    setFormData(prev => ({ ...prev, quantity: val }));
  };

  const handleAddressChange = (e) => {
    const val = e.target.value;
    if (countWords(val) > ADDRESS_MAX_WORDS) return; // hard-stop at limit
    setFormData(prev => ({ ...prev, deliveryAddress: val }));
  };

  const handleNotesChange = (e) => {
    const val = e.target.value;
    if (countWords(val) > NOTES_MAX_WORDS) return;
    setFormData(prev => ({ ...prev, notes: val }));
  };

  // ── Effects ─────────────────────────────────────────────────────────────────
  useEffect(() => { fetchPrice(); }, []);

  useEffect(() => {
    const qty = parseInt(formData.quantity);
    if (qty > 0 && qty <= QUANTITY_MAX && !fieldErrors.quantity) {
      const timer = setTimeout(checkStockAvailability, 500);
      return () => clearTimeout(timer);
    } else {
      setStockCheck(null);
    }
  }, [formData.quantity]);

  const fetchPrice = async () => {
    try {
      const data = await clientOrderApiService.getClientOrderPrice(token);
      setPricePerUnit(parseFloat(data.pricePerUnit));
    } catch (err) {
      setError('Failed to load price: ' + err.message);
    }
  };

  const checkStockAvailability = async () => {
    setCheckingStock(true);
    try {
      const data = await clientOrderApiService.checkStock(token, parseInt(formData.quantity));
      setStockCheck(data);
    } catch {
      setStockCheck(null);
    } finally {
      setCheckingStock(false);
    }
  };

  // ── Navigation ──────────────────────────────────────────────────────────────
  const handleReviewOrder = (e) => {
    e.preventDefault();
    touchAll();
    if (hasErrors || !stockCheck?.available) return;
    setError('');
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditOrder = () => {
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmPay = async () => {
    setError('');
    setLoading(true);
    try {
      const totalAmount = calculateTotal();
      const phoneNumber = formData.phoneNumber;
      const orderData   = {
        quantity:        parseInt(formData.quantity),
        deliveryAddress: formData.deliveryAddress,
        paymentMethod:   'MOMO',
        phoneNumber,
        notes:           formData.notes,
        requiresPayment: true,
      };
      const result = await clientOrderApiService.createOrderWithPayment(token, orderData);
      if (result.paypackRef) {
        setPaypackRef(result.paypackRef);
        setPaymentAmount(totalAmount);
        setPaymentPhone(phoneNumber);
        setShowPaymentModal(true);
        setFormData({ phoneNumber: user?.phone || '', quantity: '', deliveryAddress: '', notes: '' });
        setStockCheck(null);
        setTouched({});
        setStep(1);
      } else {
        throw new Error('Payment initiation failed. Please try again.');
      }
    } catch (err) {
      setError(err.message || 'Failed to create order');
      setStep(1);
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentComplete = () => {
    setShowPaymentModal(false);
    setPaypackRef(null);
    setPaymentAmount(0);
    setPaymentPhone('');
    setActivePage('my-orders');
  };

  const handlePaymentCancel = () => {
    setShowPaymentModal(false);
    setPaypackRef(null);
    setPaymentAmount(0);
    setPaymentPhone('');
  };

  const calculateTotal = () => (parseInt(formData.quantity) || 0) * pricePerUnit;

  const isFormValid = !hasErrors && stockCheck?.available && !checkingStock;

  // ── Input border helper ─────────────────────────────────────────────────────
  const inputClass = (field, extra = '') => {
    const hasErr = touched[field] && fieldErrors[field];
    const hasOk  = touched[field] && !fieldErrors[field] && formData[field];
    return [
      'w-full py-2.5 border rounded-lg text-sm outline-none transition-all',
      extra,
      hasErr ? 'border-red-400 bg-red-50 focus:ring-2 focus:ring-red-200 focus:border-red-400'
      : hasOk ? 'border-green-400 bg-green-50 focus:ring-2 focus:ring-green-200 focus:border-green-400'
      : 'border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-primary-500',
    ].join(' ');
  };

  const anyTouched = touched.phoneNumber || touched.quantity || touched.deliveryAddress;

  return (
    <div className="max-w-2xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center shadow-sm">
          <ShoppingCart className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Place New Order</h1>
          <p className="text-sm text-gray-500">Order roofing sheets with mobile money payment</p>
        </div>
      </div>

      <StepIndicator currentStep={step} />

      {/* Global Error */}
      {error && (
        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <span className="flex-1 text-sm text-red-700">{error}</span>
          <button onClick={() => setError('')} className="text-red-400 hover:text-red-600 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ══ STEP 1 ══ */}
      {step === 1 && (
        <div style={{ animation: 'slideInLeft 0.25s cubic-bezier(0.34,1.26,0.64,1)' }}>

          {/* Price + Payment cards */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center flex-shrink-0">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Current Price</p>
                <p className="text-lg font-bold text-primary-700 leading-tight">
                  {pricePerUnit.toLocaleString()}{' '}
                  <span className="text-xs font-medium text-gray-500">RWF/sheet</span>
                </p>
              </div>
            </div>
            <div className="bg-blue-50 rounded-xl border border-blue-200 p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                <Phone className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-[10px] font-semibold text-blue-400 uppercase tracking-widest">Payment</p>
                <p className="text-sm font-bold text-blue-900 leading-tight">Mobile Money</p>
                <p className="text-[10px] text-blue-600 mt-0.5">MTN / Airtel MOMO</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleReviewOrder} noValidate className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="bg-gray-50 border-b border-gray-200 px-5 py-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Order Details</p>
            </div>

            <div className="p-5 space-y-5">

              {/* Phone */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Phone Number <span className="text-red-500">*</span>
                  <span className="ml-2 text-xs font-normal text-gray-400">for MOMO payment</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Phone className={`w-4 h-4 transition-colors ${
                      touched.phoneNumber && fieldErrors.phoneNumber ? 'text-red-400'
                      : touched.phoneNumber && !fieldErrors.phoneNumber ? 'text-green-500'
                      : 'text-gray-400'
                    }`} />
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={formData.phoneNumber}
                    onChange={handlePhoneChange}
                    onBlur={() => touch('phoneNumber')}
                    className={inputClass('phoneNumber', 'pl-9 pr-16')}
                    placeholder="e.g. 0781234567"
                    maxLength={PHONE_MAX_DIGITS}
                  />
                  {/* digit counter */}
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className={`text-xs font-bold tabular-nums transition-colors ${
                      phoneDigits === PHONE_MAX_DIGITS ? 'text-green-500'
                      : phoneDigits >= 9 ? 'text-primary-500'
                      : phoneDigits > 0 ? 'text-gray-400'
                      : 'text-gray-300'
                    }`}>
                      {phoneDigits}/{PHONE_MAX_DIGITS}
                    </span>
                  </div>
                </div>
                {touched.phoneNumber && fieldErrors.phoneNumber
                  ? <FieldError msg={fieldErrors.phoneNumber} />
                  : touched.phoneNumber && !fieldErrors.phoneNumber && formData.phoneNumber
                  ? <FieldSuccess msg="Great! Payment prompt will be sent to this number." />
                  : <p className="mt-1 text-xs text-gray-400">Digits only · 9–10 digits · e.g. 0781234567</p>
                }
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Quantity <span className="text-red-500">*</span>
                  <span className="ml-2 text-xs font-normal text-gray-400">number of sheets</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Package className={`w-4 h-4 transition-colors ${
                      touched.quantity && fieldErrors.quantity ? 'text-red-400'
                      : touched.quantity && !fieldErrors.quantity && formData.quantity ? 'text-green-500'
                      : 'text-gray-400'
                    }`} />
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formData.quantity}
                    onChange={handleQuantityChange}
                    onBlur={() => touch('quantity')}
                    className={inputClass('quantity', 'pl-9 pr-4')}
                    placeholder={`1 – ${QUANTITY_MAX.toLocaleString()} sheets`}
                  />
                </div>

                {touched.quantity && fieldErrors.quantity ? (
                  <FieldError msg={fieldErrors.quantity} />
                ) : checkingStock ? (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-500">
                    <Loader className="w-3 h-3 animate-spin" />
                    Checking stock availability…
                  </p>
                ) : stockCheck && !checkingStock ? (
                  stockCheck.available
                    ? <FieldSuccess msg={stockCheck.message} />
                    : <FieldError msg={stockCheck.message} />
                ) : !touched.quantity ? (
                  <p className="mt-1 text-xs text-gray-400">
                    Whole numbers only · max {QUANTITY_MAX.toLocaleString()} sheets per order
                  </p>
                ) : null}
              </div>

              {/* Delivery Address */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Delivery Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute top-2.5 left-3 pointer-events-none">
                    <MapPin className={`w-4 h-4 transition-colors ${
                      touched.deliveryAddress && fieldErrors.deliveryAddress ? 'text-red-400'
                      : touched.deliveryAddress && !fieldErrors.deliveryAddress && formData.deliveryAddress ? 'text-green-500'
                      : 'text-gray-400'
                    }`} />
                  </div>
                  <textarea
                    value={formData.deliveryAddress}
                    onChange={handleAddressChange}
                    onBlur={() => touch('deliveryAddress')}
                    className={inputClass('deliveryAddress', 'pl-9 pr-4 resize-none')}
                    rows="2"
                    placeholder="Street, Sector, District, Province — be specific for accurate delivery"
                  />
                </div>
                {touched.deliveryAddress && fieldErrors.deliveryAddress
                  ? <FieldError msg={fieldErrors.deliveryAddress} />
                  : touched.deliveryAddress && !fieldErrors.deliveryAddress && formData.deliveryAddress
                  ? <FieldSuccess msg="Address looks complete." />
                  : <p className="mt-1 text-xs text-gray-400">Include street, sector & district</p>
                }
                <WordCounter used={addressWords} max={ADDRESS_MAX_WORDS} />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Notes
                  <span className="ml-2 text-xs font-normal text-gray-400">optional</span>
                </label>
                <div className="relative">
                  <div className="absolute top-2.5 left-3 pointer-events-none">
                    <FileText className={`w-4 h-4 transition-colors ${
                      touched.notes && fieldErrors.notes ? 'text-red-400' : 'text-gray-400'
                    }`} />
                  </div>
                  <textarea
                    value={formData.notes}
                    onChange={handleNotesChange}
                    onBlur={() => touch('notes')}
                    className={inputClass('notes', 'pl-9 pr-4 resize-none')}
                    rows="2"
                    placeholder="Any special instructions for delivery or handling?"
                  />
                </div>
                {touched.notes && fieldErrors.notes && <FieldError msg={fieldErrors.notes} />}
                <WordCounter used={notesWords} max={NOTES_MAX_WORDS} />
              </div>

              {/* Live Order Summary */}
              {formData.quantity && parseInt(formData.quantity) > 0 && !fieldErrors.quantity && (
                <div className="bg-gradient-to-br from-primary-50 to-emerald-50 border border-primary-200 rounded-xl p-4">
                  <p className="text-xs font-semibold text-primary-600 uppercase tracking-widest mb-3">Order Summary</p>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Quantity</span>
                      <span className="font-semibold text-gray-800">{parseInt(formData.quantity).toLocaleString()} sheets</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Price per sheet</span>
                      <span className="font-semibold text-gray-800">{pricePerUnit.toLocaleString()} RWF</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Payment</span>
                      <span className="font-semibold text-blue-700">Mobile Money</span>
                    </div>
                    <div className="border-t border-primary-200 pt-2 mt-1 flex justify-between items-center">
                      <span className="font-bold text-gray-900">Total</span>
                      <span className="font-bold text-xl text-primary-700">
                        {calculateTotal().toLocaleString()}{' '}
                        <span className="text-sm font-semibold">RWF</span>
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Validation summary banner — shown only after user has touched fields and tried to submit */}
              {anyTouched && hasErrors && Object.values(fieldErrors).length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <p className="text-xs font-bold text-red-700 mb-2 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Please fix the following to continue:
                  </p>
                  <ul className="space-y-1.5">
                    {Object.entries(fieldErrors)
                      .filter(([field]) => touched[field]) // only show errors for touched fields
                      .map(([, msg], i) => (
                        <li key={i} className="text-xs text-red-600 flex items-start gap-2">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0" />
                          {msg}
                        </li>
                      ))}
                  </ul>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setActivePage('client-dashboard')}
                  className="flex-none px-5 py-2.5 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`flex-1 px-5 py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 text-sm font-semibold ${
                    isFormValid
                      ? 'bg-primary-600 hover:bg-primary-700 text-white shadow-sm hover:-translate-y-0.5 active:translate-y-0'
                      : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  Review Order
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Context hint below button */}
              {!isFormValid && anyTouched && (
                <p className="text-center text-xs text-gray-400">
                  {checkingStock
                    ? 'Checking stock availability…'
                    : stockCheck && !stockCheck.available
                    ? 'Not enough stock for this quantity.'
                    : hasErrors
                    ? 'Please fix the errors above to continue.'
                    : 'Fill in all required fields to continue.'}
                </p>
              )}
            </div>
          </form>

          <style>{`
            @keyframes slideInLeft {
              from { opacity: 0; transform: translateX(-24px); }
              to   { opacity: 1; transform: translateX(0); }
            }
          `}</style>
        </div>
      )}

      {/* ══ STEP 2 ══ */}
      {step === 2 && (
        <OrderReview
          formData={formData}
          pricePerUnit={pricePerUnit}
          onEdit={handleEditOrder}
          onConfirm={handleConfirmPay}
          loading={loading}
        />
      )}

      {/* Payment Modal */}
      {showPaymentModal && paypackRef && (
        <PaymentStatusModal
          paypackRef={paypackRef}
          phoneNumber={paymentPhone}
          amount={paymentAmount}
          onComplete={handlePaymentComplete}
          onCancel={handlePaymentCancel}
        />
      )}
    </div>
  );
};

export default NewClientOrder;