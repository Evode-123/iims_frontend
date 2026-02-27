import React, { useState, useEffect } from 'react';
import {
  Cog, X, Loader, AlertCircle, Eye, User, Calendar
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';

/* ═══════════════════════════════════════════
   SHARED UI HELPERS  (same style as PendingOrders)
═══════════════════════════════════════════ */

/* ── Compact info row ── */
const InfoRow = ({ label, value }) => (
  <div className="flex items-center justify-between py-1.5 border-b border-gray-100 last:border-0">
    <span className="text-xs text-gray-400 font-medium">{label}</span>
    <span className="text-xs font-semibold text-gray-700">{value ?? '—'}</span>
  </div>
);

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
      className="bg-white rounded-2xl shadow-2xl flex flex-col w-full max-w-md"
      style={{ maxHeight: '90vh' }}
    >
      {children}
    </div>
  </div>
);

const ModalHeader = ({ title, subtitle, onClose }) => (
  <div className="bg-gradient-to-r from-purple-600 to-purple-500 rounded-t-2xl px-5 py-4 flex items-start justify-between flex-shrink-0">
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

const BtnSecondary = ({ children, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors"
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

      {/* Quick summary cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-purple-50 border border-purple-100 rounded-xl p-3 text-center">
          <p className="text-xs text-purple-600 font-medium mb-1">Total Pieces</p>
          <p className="text-2xl font-bold text-purple-700">{order.totalPieces}</p>
        </div>
        <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
          <p className="text-xs text-green-600 font-medium mb-1">Total Amount</p>
          <p className="text-lg font-bold text-green-700">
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
              <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full text-xs font-semibold">
                In Production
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
                <span className="text-xs font-bold text-purple-600">{item.totalMeters}m total</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payment info (if present) */}
      {order.paymentType && (
        <div>
          <SectionLabel>Payment Information</SectionLabel>
          <div className="bg-gray-50 rounded-xl p-3">
            <InfoRow label="Payment Type"   value={order.paymentType} />
            {order.initialPaymentMethod && (
              <InfoRow label="Method" value={order.initialPaymentMethod} />
            )}
            {order.initialAmountPaid && (
              <InfoRow
                label="Amount Paid"
                value={`${order.initialAmountPaid.toLocaleString()} RWF`}
              />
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
   MAIN COMPONENT
═══════════════════════════════════════════ */
const InProductionOrders = ({ onStatusChange }) => {
  const { token } = useAuth();
  const [orders,        setOrders]        = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  useEffect(() => { fetchInProductionOrders(); }, []);

  const fetchInProductionOrders = async () => {
    setLoading(true);
    try {
      const allOrders = await orderApiService.getAllOrders(token);
      const inProductionOrders = allOrders.filter(
        order => order.status === 'IN_PRODUCTION' || order.status === 'PAID'
      );
      setOrders(inProductionOrders);
    } catch (err) {
      setError('Failed to fetch orders: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-12 h-12 text-primary-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Orders List */}
      {orders.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <Cog className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No orders in production</p>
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
                <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full text-xs font-semibold">
                  In Production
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

              {/* Action */}
              <button
                onClick={() => { setSelectedOrder(order); setShowDetailsModal(true); }}
                className="w-full flex items-center justify-center gap-1 px-2 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors text-xs font-medium"
              >
                <Eye className="w-3.5 h-3.5" /> View Details
              </button>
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
    </div>
  );
};

export default InProductionOrders;