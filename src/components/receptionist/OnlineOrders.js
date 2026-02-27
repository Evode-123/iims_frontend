import React, { useState, useEffect } from 'react';
import { 
  ShoppingCart, Loader, AlertCircle, X, CheckCircle, 
  User, Phone, Mail, MapPin, Package, Eye, Clock, Truck, Home
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import clientOrderApiService from '../../services/clientOrderApiService';

const OnlineOrders = () => {
  const { token } = useAuth();
  const [allOrders, setAllOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('PAID');
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchAllOrders();
  }, []);

  const fetchAllOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await clientOrderApiService.getAllClientOrders(token);
      setAllOrders(data);
    } catch (err) {
      setError('Failed to load orders: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    setUpdating(true);
    setError('');
    setSuccess('');

    try {
      await clientOrderApiService.updateOrderStatus(token, orderId, newStatus);
      setSuccess('✓ Order status updated successfully!');
      fetchAllOrders();
      setShowDetailsModal(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'PAID': 'bg-green-100 text-green-800 border-green-200',
      'PREPARING': 'bg-blue-100 text-blue-800 border-blue-200',
      'READY_FOR_PICKUP': 'bg-purple-100 text-purple-800 border-purple-200',
      'DELIVERED': 'bg-gray-100 text-gray-800 border-gray-200',
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'PAID': return <CheckCircle className="w-4 h-4" />;
      case 'PREPARING': return <Clock className="w-4 h-4" />;
      case 'READY_FOR_PICKUP': return <Truck className="w-4 h-4" />;
      case 'DELIVERED': return <Home className="w-4 h-4" />;
      default: return <Package className="w-4 h-4" />;
    }
  };

  const getFilteredOrders = () => {
    return allOrders.filter(order => order.orderStatus === activeTab);
  };

  const getTabCount = (status) => {
    return allOrders.filter(order => order.orderStatus === status).length;
  };

  const filteredOrders = getFilteredOrders();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader className="w-12 h-12 text-primary-600 animate-spin mx-auto" />
          <p className="mt-4 text-gray-600">Loading online orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-800">Online Orders</h1>
        <p className="text-gray-600 mt-1">Process and track client online orders</p>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-start gap-3">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <span className="flex-1">{success}</span>
          <button onClick={() => setSuccess('')} className="flex-shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError('')} className="flex-shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Status Tabs - ALL GREEN WHEN ACTIVE */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-1">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-1">
          <button
            onClick={() => setActiveTab('PAID')}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all font-medium relative ${
              activeTab === 'PAID'
                ? 'bg-green-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <CheckCircle className="w-5 h-5" />
            <span className="hidden sm:inline">Paid</span>
            <span className="sm:hidden">Paid</span>
            {getTabCount('PAID') > 0 && (
              <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-bold ${
                activeTab === 'PAID' ? 'bg-white text-red-600' : 'bg-red-100 text-red-600'
              }`}>
                {getTabCount('PAID')}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('PREPARING')}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all font-medium relative ${
              activeTab === 'PREPARING'
                ? 'bg-green-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Clock className="w-5 h-5" />
            <span className="hidden sm:inline">Preparing</span>
            <span className="sm:hidden">Prep</span>
            {getTabCount('PREPARING') > 0 && (
              <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-bold ${
                activeTab === 'PREPARING' ? 'bg-white text-red-600' : 'bg-red-100 text-red-600'
              }`}>
                {getTabCount('PREPARING')}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('READY_FOR_PICKUP')}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all font-medium relative ${
              activeTab === 'READY_FOR_PICKUP'
                ? 'bg-green-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Truck className="w-5 h-5" />
            <span className="hidden sm:inline">Ready</span>
            <span className="sm:hidden">Ready</span>
            {getTabCount('READY_FOR_PICKUP') > 0 && (
              <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-bold ${
                activeTab === 'READY_FOR_PICKUP' ? 'bg-white text-red-600' : 'bg-red-100 text-red-600'
              }`}>
                {getTabCount('READY_FOR_PICKUP')}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('DELIVERED')}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all font-medium relative ${
              activeTab === 'DELIVERED'
                ? 'bg-green-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="hidden sm:inline">Delivered</span>
            <span className="sm:hidden">Done</span>
            {/* NO COUNT ON DELIVERED */}
          </button>
        </div>
      </div>

      {/* Orders Table - Desktop */}
      <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Order #</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Customer</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Contact</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Quantity</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Amount</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                    <ShoppingCart className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p>No {activeTab.toLowerCase().replace('_', ' ')} orders</p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-800">{order.orderNumber}</div>
                      <div className="text-xs text-gray-500">
                        {new Date(order.orderDate).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <span className="font-medium text-gray-800">{order.clientName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1 text-sm">
                        <div className="flex items-center gap-2 text-gray-600">
                          <Phone className="w-3 h-3" />
                          {order.clientPhone}
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <Mail className="w-3 h-3" />
                          {order.clientEmail}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-800">{order.quantity} sheets</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-800">
                        {parseFloat(order.totalAmount).toLocaleString()} RWF
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end">
                        <button
                          onClick={() => { setSelectedOrder(order); setShowDetailsModal(true); }}
                          className="px-4 py-2 text-primary-600 border border-primary-600 rounded-lg hover:bg-primary-50 transition-colors text-sm flex items-center gap-2"
                        >
                          <Eye className="w-4 h-4" />
                          Process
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

      {/* Orders Cards - Mobile */}
      <div className="md:hidden space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No {activeTab.toLowerCase().replace('_', ' ')} orders</p>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <div key={order.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-800">{order.orderNumber}</h3>
                  <p className="text-sm text-gray-600">{new Date(order.orderDate).toLocaleDateString()}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(order.orderStatus)} flex items-center gap-1`}>
                  {getStatusIcon(order.orderStatus)}
                  {order.orderStatus.replace('_', ' ')}
                </span>
              </div>

              <div className="space-y-2 text-sm mb-4">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-gray-400" />
                  <span className="font-medium">{order.clientName}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <Phone className="w-4 h-4" />
                  {order.clientPhone}
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <Mail className="w-4 h-4" />
                  {order.clientEmail}
                </div>
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-gray-400" />
                  <span>{order.quantity} sheets • {parseFloat(order.totalAmount).toLocaleString()} RWF</span>
                </div>
              </div>

              <button
                onClick={() => { setSelectedOrder(order); setShowDetailsModal(true); }}
                className="w-full py-2 text-primary-600 border border-primary-600 rounded-lg hover:bg-primary-50 transition-colors text-sm"
              >
                View Details & Process
              </button>
            </div>
          ))
        )}
      </div>

      {/* Details Modal - CENTERED AND SCROLLABLE */}
      {showDetailsModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white p-6 border-b border-gray-200 flex items-center justify-between z-10">
              <h2 className="text-2xl font-bold text-gray-800">Order Details</h2>
              <button 
                onClick={() => setShowDetailsModal(false)} 
                className="p-2 hover:bg-gray-100 rounded-lg"
                disabled={updating}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Customer Info */}
              <div className="bg-blue-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Customer Information
                </h3>
                <div className="grid grid-cols-1 gap-3 text-sm">
                  <div>
                    <span className="text-gray-600">Name:</span>
                    <p className="font-medium text-gray-800">{selectedOrder.clientName}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Phone:</span>
                    <p className="font-medium text-gray-800">{selectedOrder.clientPhone}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Email:</span>
                    <p className="font-medium text-gray-800">{selectedOrder.clientEmail}</p>
                  </div>
                </div>
              </div>

              {/* Order Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-800 mb-3">Order Information</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Order Number</span>
                    <p className="font-semibold text-gray-800">{selectedOrder.orderNumber}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Status</span>
                    <p>
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(selectedOrder.orderStatus)}`}>
                        {getStatusIcon(selectedOrder.orderStatus)}
                        {selectedOrder.orderStatus.replace('_', ' ')}
                      </span>
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600">Quantity</span>
                    <p className="font-semibold text-gray-800">{selectedOrder.quantity} sheets</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Total Amount</span>
                    <p className="font-semibold text-gray-800">
                      {parseFloat(selectedOrder.totalAmount).toLocaleString()} RWF
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600">Payment Method</span>
                    <p className="font-medium text-gray-800">{selectedOrder.paymentMethod}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Order Date</span>
                    <p className="font-medium text-gray-800">
                      {new Date(selectedOrder.orderDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Delivery Address */}
              {selectedOrder.deliveryAddress && (
                <div className="bg-purple-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                    <MapPin className="w-5 h-5" />
                    Delivery Address
                  </h3>
                  <p className="text-gray-800">{selectedOrder.deliveryAddress}</p>
                </div>
              )}

              {/* Notes */}
              {selectedOrder.notes && (
                <div className="bg-yellow-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-800 mb-2">Notes</h3>
                  <p className="text-gray-700">{selectedOrder.notes}</p>
                </div>
              )}

              {/* Status Update Actions */}
              {selectedOrder.orderStatus !== 'DELIVERED' && (
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4 border-2 border-green-200">
                  <h3 className="font-semibold text-gray-800 mb-3">Update Order Status</h3>
                  <div className="space-y-2">
                    {selectedOrder.orderStatus === 'PAID' && (
                      <button
                        onClick={() => handleUpdateStatus(selectedOrder.id, 'PREPARING')}
                        disabled={updating}
                        className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 font-medium"
                      >
                        {updating ? (
                          <>
                            <Loader className="w-5 h-5 animate-spin" />
                            Updating...
                          </>
                        ) : (
                          <>
                            <Clock className="w-5 h-5" />
                            Mark as Preparing
                          </>
                        )}
                      </button>
                    )}
                    {selectedOrder.orderStatus === 'PREPARING' && (
                      <button
                        onClick={() => handleUpdateStatus(selectedOrder.id, 'READY_FOR_PICKUP')}
                        disabled={updating}
                        className="w-full px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 font-medium"
                      >
                        {updating ? (
                          <>
                            <Loader className="w-5 h-5 animate-spin" />
                            Updating...
                          </>
                        ) : (
                          <>
                            <Truck className="w-5 h-5" />
                            Mark as Ready for Pickup
                          </>
                        )}
                      </button>
                    )}
                    {selectedOrder.orderStatus === 'READY_FOR_PICKUP' && (
                      <button
                        onClick={() => handleUpdateStatus(selectedOrder.id, 'DELIVERED')}
                        disabled={updating}
                        className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 font-medium"
                      >
                        {updating ? (
                          <>
                            <Loader className="w-5 h-5 animate-spin" />
                            Updating...
                          </>
                        ) : (
                          <>
                            <Home className="w-5 h-5" />
                            Mark as Delivered
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {selectedOrder.orderStatus === 'DELIVERED' && (
                <div className="bg-green-50 rounded-lg p-4 border-2 border-green-200 text-center">
                  <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-2" />
                  <p className="font-semibold text-green-900">Order Delivered</p>
                  <p className="text-sm text-green-700 mt-1">This order has been completed</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OnlineOrders;