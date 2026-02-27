import React, { useState } from 'react';
import { 
  AlertCircle, 
  CheckCircle, 
  Plus,
  Trash2,
  Calendar
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import CustomerSelector from '../orders/CustomerSelector';

const CreateCreditOrder = ({ onSuccess }) => {
  const { token } = useAuth();
  const [step, setStep] = useState(1); // 1: Customer, 2: Order Details, 3: Payment
  const [loading, setLoading] = useState(false);
  const [customer, setCustomer] = useState(null);
  const [debtWarning, setDebtWarning] = useState(null);

  // Order form
  const [orderForm, setOrderForm] = useState({
    color: 'Aluzinc',
    type: 'Risse',
    width: 90,
    bg: 30,
    shape: 'Straight',
    pricePerUnit: '',
    items: [{ lengthPerSheet: '', quantity: '' }],
    notes: ''
  });

  // Payment form
  const [paymentForm, setPaymentForm] = useState({
    paymentType: 'PARTIAL_PAYMENT', // PARTIAL_PAYMENT or CREDIT
    initialAmountPaid: '',
    paymentMethod: 'CASH',
    dueDate: '',
    notes: ''
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleCustomerSelect = (selectedCustomer, debtSummary) => {
    setCustomer(selectedCustomer);
    setDebtWarning(debtSummary);
    if (selectedCustomer) {
      setStep(2);
    }
  };

  // Order Management
  const addOrderItem = () => {
    setOrderForm({
      ...orderForm,
      items: [...orderForm.items, { lengthPerSheet: '', quantity: '' }]
    });
  };

  const removeOrderItem = (index) => {
    const newItems = orderForm.items.filter((_, i) => i !== index);
    setOrderForm({ ...orderForm, items: newItems });
  };

  const updateOrderItem = (index, field, value) => {
    const newItems = [...orderForm.items];
    newItems[index][field] = value;
    setOrderForm({ ...orderForm, items: newItems });
  };

  const calculateTotalPieces = () => {
    return orderForm.items.reduce((sum, item) => 
      sum + (parseInt(item.quantity) || 0), 0
    );
  };

  const calculateTotalAmount = () => {
    const totalPieces = calculateTotalPieces();
    const pricePerUnit = parseFloat(orderForm.pricePerUnit) || 0;
    return totalPieces * pricePerUnit;
  };

  const handleCheckDebt = async () => {
    try {
      setLoading(true);
      setError('');
      const totalAmount = calculateTotalAmount();
      const creditAmount = paymentForm.paymentType === 'CREDIT' 
        ? totalAmount 
        : totalAmount - (parseFloat(paymentForm.initialAmountPaid) || 0);

      const debtCheck = await orderApiService.checkCustomerDebt(
        token, 
        customer.id, 
        creditAmount
      );
      setDebtWarning(debtCheck);
      
      if (debtCheck.exceedsThreshold) {
        setError(debtCheck.warning + ' - You can still proceed as an accountant.');
      }
    } catch (error) {
      setError(error.message || 'Error checking customer debt');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitOrder = async () => {
    try {
      setLoading(true);
      setError('');

      // Validate order
      if (!orderForm.pricePerUnit || orderForm.items.some(item => !item.lengthPerSheet || !item.quantity)) {
        setError('Please fill in all order details');
        return;
      }

      // Validate payment
      if (paymentForm.paymentType === 'PARTIAL_PAYMENT' && !paymentForm.initialAmountPaid) {
        setError('Please enter initial payment amount');
        return;
      }

      if (!paymentForm.dueDate) {
        setError('Please select a due date');
        return;
      }

      // Create order
      const orderData = {
        customerId: customer.id,
        ...orderForm
      };

      const createdOrder = await orderApiService.createOrder(token, orderData);

      // Mark as paid with credit
      const paymentData = {
        paymentType: paymentForm.paymentType,
        initialAmountPaid: paymentForm.paymentType === 'CREDIT' 
          ? 0 
          : parseFloat(paymentForm.initialAmountPaid),
        paymentMethod: paymentForm.paymentType === 'CREDIT' 
          ? null 
          : paymentForm.paymentMethod,
        dueDate: new Date(paymentForm.dueDate).toISOString(),
        accountantApprovedCredit: true, // Auto-approve for accountant
        notes: paymentForm.notes
      };

      await orderApiService.markAsPaid(token, createdOrder.id, paymentData);

      setSuccess('Credit order created successfully!');
      setTimeout(() => {
        onSuccess();
      }, 1500);
    } catch (error) {
      setError(error.message || 'Error creating order');
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-gray-900">Step 1: Customer Information</h2>
      
      <CustomerSelector
        onCustomerSelect={handleCustomerSelect}
        selectedCustomer={customer}
      />
    </div>
  );

  const renderStep2 = () => (
    <div className="bg-white rounded-xl shadow-md p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">Step 2: Order Details</h2>
        <button
          onClick={() => setStep(1)}
          className="text-primary-600 hover:text-primary-700 font-medium"
        >
          ← Back
        </button>
      </div>

      {/* Customer Info */}
      <div className="bg-gray-50 rounded-lg p-4">
        <p className="text-sm text-gray-600">Customer</p>
        <p className="font-semibold text-gray-900">{customer.name} - {customer.phoneNumber}</p>
      </div>

      {/* Specifications */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
          <input
            type="text"
            value={orderForm.color}
            onChange={(e) => setOrderForm({ ...orderForm, color: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
          <select
            value={orderForm.type}
            onChange={(e) => setOrderForm({ ...orderForm, type: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            <option value="Risse">Risse</option>
            <option value="Matt">Matt</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Width (cm)</label>
          <select
            value={orderForm.width}
            onChange={(e) => setOrderForm({ ...orderForm, width: parseInt(e.target.value) })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            <option value={90}>90 cm</option>
            <option value={110}>110 cm</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">BG</label>
          <select
            value={orderForm.bg}
            onChange={(e) => setOrderForm({ ...orderForm, bg: parseInt(e.target.value) })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            <option value={28}>28</option>
            <option value={30}>30</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Shape</label>
          <input
            type="text"
            value={orderForm.shape}
            onChange={(e) => setOrderForm({ ...orderForm, shape: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Price per Unit (RWF) *</label>
          <input
            type="number"
            value={orderForm.pricePerUnit}
            onChange={(e) => setOrderForm({ ...orderForm, pricePerUnit: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            required
          />
        </div>
      </div>

      {/* Order Items */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-gray-700">Order Items *</label>
          <button
            type="button"
            onClick={addOrderItem}
            className="flex items-center gap-2 px-3 py-1 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm"
          >
            <Plus className="w-4 h-4" />
            Add Item
          </button>
        </div>

        {orderForm.items.map((item, index) => (
          <div key={index} className="flex gap-3 items-end">
            <div className="flex-1">
              <label className="block text-xs text-gray-600 mb-1">Length (m)</label>
              <input
                type="number"
                step="0.1"
                value={item.lengthPerSheet}
                onChange={(e) => updateOrderItem(index, 'lengthPerSheet', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="e.g., 3"
                required
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs text-gray-600 mb-1">Quantity</label>
              <input
                type="number"
                value={item.quantity}
                onChange={(e) => updateOrderItem(index, 'quantity', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="e.g., 50"
                required
              />
            </div>
            {orderForm.items.length > 1 && (
              <button
                type="button"
                onClick={() => removeOrderItem(index)}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Total */}
      <div className="bg-primary-50 border border-primary-200 rounded-lg p-4">
        <div className="flex justify-between items-center">
          <span className="font-medium text-gray-700">Total Pieces:</span>
          <span className="text-xl font-bold text-primary-600">{calculateTotalPieces()}</span>
        </div>
        <div className="flex justify-between items-center mt-2">
          <span className="font-medium text-gray-700">Total Amount:</span>
          <span className="text-xl font-bold text-primary-600">
            {calculateTotalAmount().toLocaleString()} RWF
          </span>
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
        <textarea
          value={orderForm.notes}
          onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
          rows={3}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          placeholder="Any additional notes..."
        />
      </div>

      <div className="flex justify-end">
        <button
          onClick={() => setStep(3)}
          className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          Continue to Payment
        </button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="bg-white rounded-xl shadow-md p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">Step 3: Payment Details</h2>
        <button
          onClick={() => setStep(2)}
          className="text-primary-600 hover:text-primary-700 font-medium"
        >
          ← Back
        </button>
      </div>

      {/* Order Summary */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="font-semibold text-gray-900 mb-2">Order Summary</h3>
        <div className="space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Customer:</span>
            <span className="font-medium">{customer.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Total Pieces:</span>
            <span className="font-medium">{calculateTotalPieces()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Total Amount:</span>
            <span className="font-medium">{calculateTotalAmount().toLocaleString()} RWF</span>
          </div>
        </div>
      </div>

      {/* Debt Warning */}
      {debtWarning && (
        <div className={`border-l-4 rounded-lg p-4 ${
          debtWarning.exceedsThreshold 
            ? 'bg-red-50 border-red-500' 
            : debtWarning.hasHighDebt
            ? 'bg-amber-50 border-amber-500'
            : 'bg-green-50 border-green-500'
        }`}>
          <p className={`font-semibold ${
            debtWarning.exceedsThreshold 
              ? 'text-red-900' 
              : debtWarning.hasHighDebt
              ? 'text-amber-900'
              : 'text-green-900'
          }`}>
            {debtWarning.message}
          </p>
          {debtWarning.hasHighDebt && (
            <p className="text-sm mt-2">
              Current Debt: {debtWarning.currentDebt.toLocaleString()} RWF
            </p>
          )}
        </div>
      )}

      {/* Payment Type */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Payment Type *</label>
        <select
          value={paymentForm.paymentType}
          onChange={(e) => setPaymentForm({ ...paymentForm, paymentType: e.target.value })}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
        >
          <option value="PARTIAL_PAYMENT">Partial Payment</option>
          <option value="CREDIT">Full Credit</option>
        </select>
      </div>

      {/* Initial Payment (only for PARTIAL_PAYMENT) */}
      {paymentForm.paymentType === 'PARTIAL_PAYMENT' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Initial Payment Amount (RWF) *
            </label>
            <input
              type="number"
              value={paymentForm.initialAmountPaid}
              onChange={(e) => setPaymentForm({ ...paymentForm, initialAmountPaid: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method *</label>
            <select
              value={paymentForm.paymentMethod}
              onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="CASH">Cash</option>
              <option value="MOMO">Mobile Money</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CHEQUE">Cheque</option>
            </select>
          </div>
        </div>
      )}

      {/* Credit Details */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Due Date * <Calendar className="inline w-4 h-4" />
        </label>
        <input
          type="date"
          value={paymentForm.dueDate}
          onChange={(e) => setPaymentForm({ ...paymentForm, dueDate: e.target.value })}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          required
        />
      </div>

      {/* Credit Amount Display */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex justify-between items-center">
          <span className="font-medium text-gray-700">Credit Amount:</span>
          <span className="text-xl font-bold text-blue-600">
            {paymentForm.paymentType === 'CREDIT' 
              ? calculateTotalAmount().toLocaleString()
              : (calculateTotalAmount() - (parseFloat(paymentForm.initialAmountPaid) || 0)).toLocaleString()
            } RWF
          </span>
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Payment Notes</label>
        <textarea
          value={paymentForm.notes}
          onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
          rows={3}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          placeholder="Any payment-related notes..."
        />
      </div>

      {/* Check Debt Button */}
      <button
        onClick={handleCheckDebt}
        disabled={loading}
        className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:bg-gray-400"
      >
        {loading ? 'Checking...' : 'Check Customer Debt Status'}
      </button>

      {/* Submit Button */}
      <button
        onClick={handleSubmitOrder}
        disabled={loading}
        className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:bg-gray-400 font-semibold"
      >
        {loading ? 'Creating Order...' : 'Create Credit Order'}
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Progress Steps */}
      <div className="bg-white rounded-lg shadow-md p-4">
        <div className="flex items-center justify-between">
          {[1, 2, 3].map((stepNum) => (
            <div key={stepNum} className="flex items-center flex-1">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full font-semibold ${
                step >= stepNum 
                  ? 'bg-primary-600 text-white' 
                  : 'bg-gray-200 text-gray-600'
              }`}>
                {stepNum}
              </div>
              {stepNum < 3 && (
                <div className={`flex-1 h-1 mx-2 ${
                  step > stepNum ? 'bg-primary-600' : 'bg-gray-200'
                }`} />
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2 text-xs sm:text-sm text-gray-600">
          <span>Customer</span>
          <span>Order Details</span>
          <span>Payment</span>
        </div>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
            <p className="text-red-800">{error}</p>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
            <p className="text-green-800">{success}</p>
          </div>
        </div>
      )}

      {/* Step Content */}
      {step === 1 && renderStep1()}
      {step === 2 && renderStep2()}
      {step === 3 && renderStep3()}
    </div>
  );
};

export default CreateCreditOrder;