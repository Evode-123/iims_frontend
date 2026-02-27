import React, { useState, useEffect } from 'react';
import { 
  AlertCircle, 
  CheckCircle,
  Plus,
  Trash2,
  Calendar,
  Package
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import CustomerSelector from '../orders/CustomerSelector';

const CreateCreditSale = ({ onSuccess }) => {
  const { token } = useAuth();
  const [step, setStep] = useState(1); // 1: Customer, 2: Sale Details, 3: Payment
  const [loading, setLoading] = useState(false);
  const [customer, setCustomer] = useState(null);
  const [debtWarning, setDebtWarning] = useState(null);
  const [availableProducts, setAvailableProducts] = useState([]);

  // Sale form
  const [saleForm, setSaleForm] = useState({
    items: [{ roofingSheetId: '', quantitySold: '', pricePerUnit: '' }],
    notes: ''
  });

  // Payment form
  const [paymentForm, setPaymentForm] = useState({
    paymentType: 'PARTIAL_PAYMENT',
    initialAmountPaid: '',
    paymentMethod: 'CASH',
    dueDate: '',
    notes: ''
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadAvailableProducts();
  }, []);

  const loadAvailableProducts = async () => {
    try {
      const response = await orderApiService.getAvailableProducts(token);
      setAvailableProducts(response.products || []);
    } catch (error) {
      console.error('Error loading products:', error);
    }
  };

  const handleCustomerSelect = (selectedCustomer, debtSummary) => {
    setCustomer(selectedCustomer);
    setDebtWarning(debtSummary);
    if (selectedCustomer) {
      setStep(2);
    }
  };

  // Sale item management
  const addSaleItem = () => {
    setSaleForm({
      ...saleForm,
      items: [...saleForm.items, { roofingSheetId: '', quantitySold: '', pricePerUnit: '' }]
    });
  };

  const removeSaleItem = (index) => {
    const newItems = saleForm.items.filter((_, i) => i !== index);
    setSaleForm({ ...saleForm, items: newItems });
  };

  const updateSaleItem = (index, field, value) => {
    const newItems = [...saleForm.items];
    newItems[index][field] = value;
    setSaleForm({ ...saleForm, items: newItems });
  };

  const calculateTotalQuantity = () => {
    return saleForm.items.reduce((sum, item) => 
      sum + (parseInt(item.quantitySold) || 0), 0
    );
  };

  const calculateTotalAmount = () => {
    return saleForm.items.reduce((sum, item) => {
      const quantity = parseInt(item.quantitySold) || 0;
      const price = parseFloat(item.pricePerUnit) || 0;
      return sum + (quantity * price);
    }, 0);
  };

  const getProductInfo = (roofingSheetId) => {
    return availableProducts.find(p => p.roofingSheetId === parseInt(roofingSheetId));
  };

  const handleSubmitSale = async () => {
    try {
      setLoading(true);
      setError('');

      // Validate sale items
      if (saleForm.items.some(item => !item.roofingSheetId || !item.quantitySold || !item.pricePerUnit)) {
        setError('Please fill in all sale item details');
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

      // Create sale
      const saleData = {
        customerId: customer.id,
        items: saleForm.items.map(item => ({
          roofingSheetId: parseInt(item.roofingSheetId),
          quantitySold: parseInt(item.quantitySold),
          pricePerUnit: parseFloat(item.pricePerUnit)
        })),
        paymentType: paymentForm.paymentType,
        initialAmountPaid: paymentForm.paymentType === 'CREDIT' 
          ? 0 
          : parseFloat(paymentForm.initialAmountPaid),
        paymentMethod: paymentForm.paymentType === 'CREDIT' 
          ? null 
          : paymentForm.paymentMethod,
        dueDate: new Date(paymentForm.dueDate).toISOString(),
        accountantApprovedCredit: true,
        notes: saleForm.notes + (paymentForm.notes ? '\n' + paymentForm.notes : '')
      };

      await orderApiService.createSale(token, saleData);

      setSuccess('Credit sale created successfully!');
      setTimeout(() => {
        onSuccess();
      }, 1500);
    } catch (error) {
      setError(error.message || 'Error creating sale');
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
        <h2 className="text-xl font-bold text-gray-900">Step 2: Sale Details</h2>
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

      {/* Available Products Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <Package className="inline w-4 h-4 mr-1" />
          {availableProducts.length} production batches available
        </p>
      </div>

      {/* Sale Items */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-gray-700">Sale Items *</label>
          <button
            type="button"
            onClick={addSaleItem}
            className="flex items-center gap-2 px-3 py-1 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm"
          >
            <Plus className="w-4 h-4" />
            Add Item
          </button>
        </div>

        {saleForm.items.map((item, index) => {
          const product = getProductInfo(item.roofingSheetId);
          return (
            <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Production Batch *</label>
                  <select
                    value={item.roofingSheetId}
                    onChange={(e) => updateSaleItem(index, 'roofingSheetId', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    required
                  >
                    <option value="">Select batch</option>
                    {availableProducts.map(product => (
                      <option key={product.roofingSheetId} value={product.roofingSheetId}>
                        {product.productionNumber} ({product.availableQuantity} available)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-gray-600 mb-1">
                    Quantity * {product && `(Max: ${product.availableQuantity})`}
                  </label>
                  <input
                    type="number"
                    value={item.quantitySold}
                    onChange={(e) => updateSaleItem(index, 'quantitySold', e.target.value)}
                    max={product?.availableQuantity}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    placeholder="Quantity"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-600 mb-1">Price per Unit (RWF) *</label>
                  <input
                    type="number"
                    value={item.pricePerUnit}
                    onChange={(e) => updateSaleItem(index, 'pricePerUnit', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    placeholder="Price"
                    required
                  />
                </div>
              </div>

              {product && (
                <div className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
                  Length: {product.lengthPerSheet}m | Production: {new Date(product.productionDate).toLocaleDateString()}
                </div>
              )}

              {saleForm.items.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSaleItem(index)}
                  className="flex items-center gap-2 text-sm text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                  Remove
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Total */}
      <div className="bg-primary-50 border border-primary-200 rounded-lg p-4">
        <div className="flex justify-between items-center">
          <span className="font-medium text-gray-700">Total Quantity:</span>
          <span className="text-xl font-bold text-primary-600">{calculateTotalQuantity()}</span>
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
          value={saleForm.notes}
          onChange={(e) => setSaleForm({ ...saleForm, notes: e.target.value })}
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

      {/* Sale Summary */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="font-semibold text-gray-900 mb-2">Sale Summary</h3>
        <div className="space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Customer:</span>
            <span className="font-medium">{customer.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Total Quantity:</span>
            <span className="font-medium">{calculateTotalQuantity()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Total Amount:</span>
            <span className="font-medium">{calculateTotalAmount().toLocaleString()} RWF</span>
          </div>
        </div>
      </div>

      {/* Debt Warning */}
      {debtWarning && debtWarning.hasHighDebt && (
        <div className={`border-l-4 rounded-lg p-4 ${
          debtWarning.exceedsThreshold 
            ? 'bg-red-50 border-red-500' 
            : 'bg-amber-50 border-amber-500'
        }`}>
          <p className={`font-semibold ${
            debtWarning.exceedsThreshold ? 'text-red-900' : 'text-amber-900'
          }`}>
            {debtWarning.message}
          </p>
          <p className="text-sm mt-2">
            Current Debt: {debtWarning.currentDebt.toLocaleString()} RWF
          </p>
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

      {/* Initial Payment */}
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

      {/* Due Date */}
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

      {/* Submit Button */}
      <button
        onClick={handleSubmitSale}
        disabled={loading}
        className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:bg-gray-400 font-semibold"
      >
        {loading ? 'Creating Sale...' : 'Create Credit Sale'}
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
          <span>Sale Details</span>
          <span>Payment</span>
        </div>
      </div>

      {/* Messages */}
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

export default CreateCreditSale;