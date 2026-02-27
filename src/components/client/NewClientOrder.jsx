import React, { useState, useEffect } from 'react';
import { 
  ShoppingCart, Package, DollarSign, Loader, 
  CheckCircle, AlertCircle, X, MapPin, FileText, Phone,
  ArrowRight, Sparkles, ChevronRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import clientOrderApiService from '../../services/clientOrderApiService';
import PaymentStatusModal from './PaymentStatusModal';

const NewClientOrder = ({ setActivePage }) => {
  const { token, user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [checkingStock, setCheckingStock] = useState(false);
  const [error, setError] = useState('');
  const [pricePerUnit, setPricePerUnit] = useState(0);
  const [stockCheck, setStockCheck] = useState(null);
  
  const [paymentInitiated, setPaymentInitiated] = useState(false);
  const [paypackRef, setPaypackRef] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentPhone, setPaymentPhone] = useState('');

  const [formData, setFormData] = useState({
    quantity: '',
    deliveryAddress: '',
    phoneNumber: user?.phone || '',
    notes: ''
  });

  useEffect(() => { fetchPrice(); }, []);

  useEffect(() => {
    if (formData.quantity && parseInt(formData.quantity) > 0) {
      const timer = setTimeout(() => { checkStockAvailability(); }, 500);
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
    } catch (err) {
      setStockCheck(null);
    } finally {
      setCheckingStock(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (!formData.phoneNumber || formData.phoneNumber.trim() === '') {
        throw new Error('Phone number is required for mobile money payment');
      }
      const totalAmount = calculateTotal();
      const phoneNumber = formData.phoneNumber;
      const orderData = {
        quantity: parseInt(formData.quantity),
        deliveryAddress: formData.deliveryAddress,
        paymentMethod: 'MOMO',
        phoneNumber: phoneNumber,
        notes: formData.notes,
        requiresPayment: true
      };
      const result = await clientOrderApiService.createOrderWithPayment(token, orderData);
      if (result.paypackRef) {
        setPaypackRef(result.paypackRef);
        setPaymentAmount(totalAmount);
        setPaymentPhone(phoneNumber);
        setPaymentInitiated(true);
        setShowPaymentModal(true);
        setFormData({ quantity: '', deliveryAddress: '', phoneNumber: user?.phone || '', notes: '' });
        setStockCheck(null);
      } else {
        throw new Error('Payment initiation failed. Please try again.');
      }
    } catch (err) {
      setError(err.message || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentComplete = () => {
    setShowPaymentModal(false);
    setPaymentInitiated(false);
    setPaypackRef(null);
    setPaymentAmount(0);
    setPaymentPhone('');
    setActivePage('my-orders');
  };

  const handlePaymentCancel = () => {
    setShowPaymentModal(false);
    setPaymentInitiated(false);
    setPaypackRef(null);
    setPaymentAmount(0);
    setPaymentPhone('');
  };

  const calculateTotal = () => {
    const quantity = parseInt(formData.quantity) || 0;
    return quantity * pricePerUnit;
  };

  const isFormValid = formData.phoneNumber && formData.quantity && formData.deliveryAddress && stockCheck?.available && !checkingStock;

  return (
    <div className="max-w-2xl mx-auto space-y-5">

      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center shadow-sm">
          <ShoppingCart className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Place New Order</h1>
          <p className="text-sm text-gray-500">Order roofing sheets with mobile money payment</p>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <span className="flex-1 text-sm text-red-700">{error}</span>
          <button onClick={() => setError('')} className="text-red-400 hover:text-red-600 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Price + Payment Method - combined compact row */}
      <div className="grid grid-cols-2 gap-3">
        {/* Price Card */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <DollarSign className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Current Price</p>
            <p className="text-lg font-bold text-primary-700 leading-tight">
              {pricePerUnit.toLocaleString()} <span className="text-xs font-medium text-gray-500">RWF/sheet</span>
            </p>
          </div>
        </div>

        {/* Payment Method Card */}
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

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        
        {/* Form header bar */}
        <div className="bg-gray-50 border-b border-gray-200 px-5 py-3">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Order Details</p>
        </div>

        <div className="p-5 space-y-5">

          {/* Phone Number */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Phone Number <span className="text-red-500">*</span>
              <span className="ml-2 text-xs font-normal text-gray-400">for MOMO payment</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Phone className="w-4 h-4 text-gray-400" />
              </div>
              <input
                type="tel"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                placeholder="e.g., 0781234567"
                required
                disabled={loading}
              />
            </div>
            <p className="mt-1 text-xs text-gray-400">You'll receive a payment prompt on this number</p>
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Quantity <span className="text-red-500">*</span>
              <span className="ml-2 text-xs font-normal text-gray-400">number of sheets</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Package className="w-4 h-4 text-gray-400" />
              </div>
              <input
                type="number"
                min="1"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                placeholder="Enter number of sheets"
                required
                disabled={loading}
              />
            </div>
            {/* Stock Check */}
            {checkingStock && (
              <div className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-500">
                <Loader className="w-3 h-3 animate-spin" />
                Checking availability...
              </div>
            )}
            {stockCheck && !checkingStock && (
              <div className={`mt-1.5 flex items-center gap-1.5 text-xs font-medium ${
                stockCheck.available ? 'text-green-600' : 'text-red-600'
              }`}>
                {stockCheck.available
                  ? <><CheckCircle className="w-3.5 h-3.5" />{stockCheck.message}</>
                  : <><AlertCircle className="w-3.5 h-3.5" />{stockCheck.message}</>
                }
              </div>
            )}
          </div>

          {/* Delivery Address */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Delivery Address <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute top-2.5 left-3 pointer-events-none">
                <MapPin className="w-4 h-4 text-gray-400" />
              </div>
              <textarea
                value={formData.deliveryAddress}
                onChange={(e) => setFormData({ ...formData, deliveryAddress: e.target.value })}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
                rows="2"
                placeholder="Enter your full delivery address"
                required
                disabled={loading}
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Notes
              <span className="ml-2 text-xs font-normal text-gray-400">optional</span>
            </label>
            <div className="relative">
              <div className="absolute top-2.5 left-3 pointer-events-none">
                <FileText className="w-4 h-4 text-gray-400" />
              </div>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
                rows="2"
                placeholder="Any special instructions?"
                disabled={loading}
              />
            </div>
          </div>

          {/* Order Summary */}
          {formData.quantity && parseInt(formData.quantity) > 0 && (
            <div className="bg-gradient-to-br from-primary-50 to-emerald-50 border border-primary-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-primary-600 uppercase tracking-widest mb-3">Order Summary</p>
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-600">Quantity</span>
                  <span className="font-semibold text-gray-800">{formData.quantity} sheets</span>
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
                  <span className="font-bold text-xl text-primary-700">{calculateTotal().toLocaleString()} <span className="text-sm font-semibold">RWF</span></span>
                </div>
              </div>
            </div>
          )}

          {/* Payment Process Steps */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <p className="text-xs font-semibold text-amber-700 uppercase tracking-widest mb-2.5">How Payment Works</p>
            <div className="space-y-2">
              {[
                'Click "Pay with Mobile Money" below',
                `A prompt is sent to ${formData.phoneNumber || 'your number'}`,
                'Enter your PIN to confirm',
                'Order confirmed automatically'
              ].map((step, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <div className="w-5 h-5 bg-amber-400 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-[10px] font-bold text-white">{i + 1}</span>
                  </div>
                  <p className="text-xs text-amber-800 leading-relaxed">{step}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={() => setActivePage('client-dashboard')}
              disabled={loading}
              className="flex-none px-5 py-2.5 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !stockCheck?.available || checkingStock || !formData.phoneNumber || !formData.deliveryAddress || !formData.quantity}
              className="flex-1 px-5 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm font-semibold shadow-sm shadow-primary-200 hover:shadow-primary-300 hover:-translate-y-0.5 active:translate-y-0"
            >
              {loading ? (
                <><Loader className="w-4 h-4 animate-spin" />Processing...</>
              ) : (
                <><ShoppingCart className="w-4 h-4" />Pay with Mobile Money<ArrowRight className="w-4 h-4 ml-1" /></>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Payment Status Modal */}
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