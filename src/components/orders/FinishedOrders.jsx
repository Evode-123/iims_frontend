import React, { useState, useEffect } from 'react';
import {
  Package, Truck, X, Loader, AlertCircle, CheckCircle, Eye
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import { USER_ROLES } from '../../utils/constants';

/* ═══════════════════════════════════════════
   SHARED UI HELPERS  (same style as PendingOrders)
═══════════════════════════════════════════ */

const InfoRow = ({ label, value }) => (
  <div className="flex items-center justify-between py-1.5 border-b border-gray-100 last:border-0">
    <span className="text-xs text-gray-400 font-medium">{label}</span>
    <span className="text-xs font-semibold text-gray-700">{value ?? '—'}</span>
  </div>
);

const SectionLabel = ({ children }) => (
  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{children}</p>
);

const Modal = ({ onClose, children }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center p-4"
    style={{ backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)' }}
  >
    <div
      className="bg-white rounded-2xl shadow-2xl flex flex-col w-full max-w-md"
      style={{ maxHeight: '90vh' }}
    >
      {children}
    </div>
  </div>
);

const ModalHeader = ({ title, subtitle, onClose, accentClass = 'from-green-600 to-emerald-500' }) => (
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

const BtnPrimary = ({ children, onClick, disabled, loading, colorClass = 'bg-blue-600 hover:bg-blue-700' }) => (
  <button
    type="button"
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
   VIEW MODAL  (compact, no notes)
═══════════════════════════════════════════ */
const ViewModal = ({ order, onClose }) => (
  <Modal onClose={onClose}>
    <ModalHeader
      title={order.orderNumber}
      subtitle={`Customer: ${order.customerName}`}
      onClose={onClose}
    />
    <ModalBody>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
          <p className="text-xs text-green-600 font-medium mb-1">Total Pieces</p>
          <p className="text-2xl font-bold text-green-700">{order.totalPieces}</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
          <p className="text-xs text-emerald-600 font-medium mb-1">Total Amount</p>
          <p className="text-lg font-bold text-emerald-700">
            {order.totalAmount?.toLocaleString()} <span className="text-xs">RWF</span>
          </p>
        </div>
      </div>

      {/* Order info */}
      <div>
        <SectionLabel>Order Info</SectionLabel>
        <div className="bg-gray-50 rounded-xl p-3">
          <InfoRow
            label="Status"
            value={
              <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                Finished
              </span>
            }
          />
          <InfoRow label="Order Date" value={new Date(order.orderDate).toLocaleDateString()} />
          <InfoRow label="Created By"  value={order.createdBy} />
          {order.createdAt && (
            <InfoRow label="Created At" value={new Date(order.createdAt).toLocaleString()} />
          )}
        </div>
      </div>

      {/* Specifications */}
      <div>
        <SectionLabel>Product Specifications</SectionLabel>
        <div className="bg-gray-50 rounded-xl p-3">
          <InfoRow label="Color" value={order.color} />
          <InfoRow label="Type"  value={order.type} />
          <InfoRow label="Width" value={`${order.width} cm`} />
          <InfoRow label="BG"    value={order.bg} />
          {order.shape && <InfoRow label="Shape" value={order.shape} />}
        </div>
      </div>

      {/* Items */}
      {order.items?.length > 0 && (
        <div>
          <SectionLabel>Order Items ({order.items.length})</SectionLabel>
          <div className="space-y-1.5">
            {order.items.map((item, i) => (
              <div
                key={i}
                className="flex items-center justify-between bg-gray-50 border border-gray-100 rounded-lg px-3 py-2"
              >
                <span className="text-xs text-gray-600">
                  <span className="font-semibold text-gray-800">{item.lengthPerSheet}m</span>
                  {' × '}
                  {item.quantity} sheets
                </span>
                <span className="text-xs font-bold text-green-600">{item.totalMeters}m total</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payment info */}
      {order.paymentType && (
        <div>
          <SectionLabel>Payment Information</SectionLabel>
          <div className="bg-gray-50 rounded-xl p-3">
            <InfoRow label="Payment Type" value={order.paymentType} />
            {order.initialPaymentMethod && (
              <InfoRow label="Method" value={order.initialPaymentMethod} />
            )}
            {order.initialAmountPaid && (
              <InfoRow label="Amount Paid" value={`${order.initialAmountPaid.toLocaleString()} RWF`} />
            )}
          </div>
        </div>
      )}

    </ModalBody>
    <ModalFooter>
      <BtnSecondary onClick={onClose}>Close</BtnSecondary>
    </ModalFooter>
  </Modal>
);

/* ═══════════════════════════════════════════
   DELIVER CONFIRMATION MODAL  (compact)
═══════════════════════════════════════════ */
const DeliverModal = ({ order, onClose, onConfirm, processing }) => (
  <Modal onClose={onClose}>
    <ModalHeader
      title="Mark as Delivered"
      subtitle={`${order.orderNumber} · ${order.customerName}`}
      onClose={onClose}
      accentClass="from-blue-600 to-blue-500"
    />
    <ModalBody>

      {/* Confirmation message */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-center">
        <Truck className="w-8 h-8 text-blue-400 mx-auto mb-2" />
        <p className="text-sm text-blue-800 font-medium">
          Confirm delivery for this order?
        </p>
      </div>

      {/* Order summary */}
      <div>
        <SectionLabel>Order Summary</SectionLabel>
        <div className="bg-gray-50 rounded-xl p-3">
          <InfoRow label="Order"    value={order.orderNumber} />
          <InfoRow label="Customer" value={order.customerName} />
          <InfoRow label="Pieces"   value={order.totalPieces} />
          <InfoRow label="Total"    value={`${order.totalAmount?.toLocaleString()} RWF`} />
        </div>
      </div>

    </ModalBody>
    <ModalFooter>
      <BtnSecondary onClick={onClose} disabled={processing}>Cancel</BtnSecondary>
      <BtnPrimary
        onClick={onConfirm}
        loading={processing}
        colorClass="bg-blue-600 hover:bg-blue-700"
      >
        <Truck className="w-4 h-4" /> Confirm Delivery
      </BtnPrimary>
    </ModalFooter>
  </Modal>
);

/* ═══════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════ */
const FinishedOrders = ({ onStatusChange }) => {
  const { token, user } = useAuth();
  const [orders,        setOrders]        = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState('');
  const [success,       setSuccess]       = useState('');
  const [processing,    setProcessing]    = useState(false);

  const [selectedOrder,    setSelectedOrder]    = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showDeliverModal, setShowDeliverModal] = useState(false);

  const canDeliverOrders =
    user?.role === USER_ROLES.RECEPTIONIST || user?.role === USER_ROLES.ADMIN;

  useEffect(() => { fetchFinishedOrders(); }, []);

  const fetchFinishedOrders = async () => {
    setLoading(true);
    try {
      const allOrders = await orderApiService.getAllOrders(token);
      setOrders(allOrders.filter(o => o.status === 'FINISHED'));
    } catch (err) {
      setError('Failed to fetch orders: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsDelivered = async () => {
    setError('');
    setSuccess('');
    setProcessing(true);
    try {
      await orderApiService.deliverOrder(token, selectedOrder.id, {
        deliveryDate: new Date().toISOString(),
        notes: 'Order delivered to customer',
      });
      setSuccess('Order marked as delivered successfully!');
      setShowDeliverModal(false);
      fetchFinishedOrders();
      if (onStatusChange) onStatusChange();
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
        <Loader className="w-10 h-10 text-green-500 animate-spin" />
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

      {/* Permission notice */}
      {!canDeliverOrders && (
        <div className="p-3 bg-blue-50 border border-blue-200 text-blue-700 rounded-xl flex items-start gap-2 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>You can view finished orders, but only Receptionists can mark them as delivered.</span>
        </div>
      )}

      {/* ── Orders grid ── */}
      {orders.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <Package className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No finished orders</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow"
            >
              {/* Card header */}
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-bold text-gray-800 text-sm">{order.orderNumber}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">{order.customerName}</p>
                </div>
                <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                  Finished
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
                  <p className="text-sm font-bold text-green-600">
                    {order.totalAmount.toLocaleString()} RWF
                  </p>
                </div>
              </div>

              {/* Spec pill */}
              <p className="text-xs text-gray-500 mb-3">
                {order.color} · {order.type} · {order.width}cm
              </p>

              {/* Actions */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => { setSelectedOrder(order); setShowDetailsModal(true); }}
                  className="flex items-center justify-center gap-1 px-2 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors text-xs font-medium"
                >
                  <Eye className="w-3.5 h-3.5" /> View
                </button>
                <button
                  onClick={() => { setSelectedOrder(order); setShowDeliverModal(true); }}
                  disabled={!canDeliverOrders}
                  className="flex items-center justify-center gap-1 px-2 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-xs font-medium disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed"
                  title={!canDeliverOrders ? 'Only Receptionists can deliver orders' : ''}
                >
                  <Truck className="w-3.5 h-3.5" /> Deliver
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View Details Modal */}
      {showDetailsModal && selectedOrder && (
        <ViewModal
          order={selectedOrder}
          onClose={() => setShowDetailsModal(false)}
        />
      )}

      {/* Deliver Confirmation Modal */}
      {showDeliverModal && selectedOrder && canDeliverOrders && (
        <DeliverModal
          order={selectedOrder}
          onClose={() => setShowDeliverModal(false)}
          onConfirm={handleMarkAsDelivered}
          processing={processing}
        />
      )}
    </div>
  );
};

export default FinishedOrders;