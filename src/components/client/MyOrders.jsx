import React, { useState, useEffect } from 'react';
import {
  Package, Eye, X, Loader, CheckCircle, AlertCircle,
  Clock, Truck, MapPin, Calendar, DollarSign, Phone,
  Search, Filter, Bell, XCircle, ChevronDown
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import clientOrderApiService from '../../services/clientOrderApiService';

/* ═══════════════════════════════════════════
   CONSTANTS
═══════════════════════════════════════════ */
const MAX_CANCEL_REASON = 300;

/* ═══════════════════════════════════════════
   STATUS HELPERS
═══════════════════════════════════════════ */
const STATUS_CONFIG = {
  PENDING_PAYMENT:  { bg: 'bg-yellow-100',  text: 'text-yellow-700',  icon: Clock,         label: 'Pending Payment'  },
  PAID:             { bg: 'bg-green-100',    text: 'text-green-700',   icon: CheckCircle,   label: 'Paid'             },
  PREPARING:        { bg: 'bg-blue-100',     text: 'text-blue-700',    icon: Package,       label: 'Preparing'        },
  READY_FOR_PICKUP: { bg: 'bg-purple-100',   text: 'text-purple-700',  icon: Truck,         label: 'Ready for Pickup' },
  DELIVERED:        { bg: 'bg-emerald-100',  text: 'text-emerald-700', icon: CheckCircle,   label: 'Delivered'        },
  CANCELLED:        { bg: 'bg-red-100',      text: 'text-red-700',     icon: XCircle,       label: 'Cancelled'        },
};

const PAY_STATUS_CONFIG = {
  PENDING: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Pending' },
  PAID:    { bg: 'bg-green-100',  text: 'text-green-700',  label: 'Paid'    },
  FAILED:  { bg: 'bg-red-100',    text: 'text-red-700',    label: 'Failed'  },
  EXPIRED: { bg: 'bg-gray-100',   text: 'text-gray-600',   label: 'Expired' },
};

const StatusBadge = ({ status, config }) => {
  const cfg = config[status] || { bg: 'bg-gray-100', text: 'text-gray-600', label: status, icon: Package };
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
      {Icon && <Icon className="w-3 h-3" />}
      {cfg.label}
    </span>
  );
};

/* ═══════════════════════════════════════════
   SHARED MODAL PRIMITIVES  (same as PendingOrders)
═══════════════════════════════════════════ */
const Modal = ({ onClose, children, wide = false }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center p-4"
    style={{ backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)' }}
  >
    <div
      className={`bg-white rounded-2xl shadow-2xl flex flex-col w-full ${wide ? 'max-w-xl' : 'max-w-md'}`}
      style={{ maxHeight: '90vh' }}
    >
      {children}
    </div>
  </div>
);

const ModalHeader = ({ title, subtitle, onClose, accentClass = 'from-indigo-600 to-blue-500' }) => (
  <div className={`bg-gradient-to-r ${accentClass} rounded-t-2xl px-5 py-4 flex items-start justify-between flex-shrink-0`}>
    <div>
      <h2 className="text-base font-bold text-white leading-tight">{title}</h2>
      {subtitle && <p className="text-xs text-white/75 mt-0.5">{subtitle}</p>}
    </div>
    <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg transition-colors ml-4 flex-shrink-0">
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

const BtnPrimary = ({ children, onClick, type = 'button', disabled, loading, colorClass = 'bg-indigo-600 hover:bg-indigo-700' }) => (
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

/* ── Compact info row ── */
const InfoRow = ({ label, value }) =>
  value ? (
    <div className="flex items-start justify-between py-1.5 border-b border-gray-100 last:border-0 gap-4">
      <span className="text-xs text-gray-400 font-medium flex-shrink-0">{label}</span>
      <span className="text-xs font-semibold text-gray-700 text-right">{value}</span>
    </div>
  ) : null;

const SectionLabel = ({ children }) => (
  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{children}</p>
);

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
    <span className={`text-xs tabular-nums font-medium ${at ? 'text-red-500' : near ? 'text-amber-500' : 'text-gray-300'}`}>
      {current}/{max}
    </span>
  );
};

/* ═══════════════════════════════════════════
   DETAILS MODAL
═══════════════════════════════════════════ */
const DetailsModal = ({ order, onClose }) => {
  const statusCfg  = STATUS_CONFIG[order.orderStatus]  || {};
  const paymentCfg = PAY_STATUS_CONFIG[order.paymentStatus] || {};

  return (
    <Modal onClose={onClose} wide>
      <ModalHeader
        title={order.orderNumber}
        subtitle="Order Details"
        onClose={onClose}
        accentClass="from-indigo-600 to-blue-500"
      />
      <ModalBody>

        {/* Summary cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 text-center">
            <p className="text-xs text-indigo-500 font-medium mb-1">Quantity</p>
            <p className="text-2xl font-bold text-indigo-700">{order.quantity}</p>
            <p className="text-xs text-indigo-400">sheets</p>
          </div>
          <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
            <p className="text-xs text-green-500 font-medium mb-1">Total Amount</p>
            <p className="text-lg font-bold text-green-700">
              {parseFloat(order.totalAmount).toLocaleString()}
            </p>
            <p className="text-xs text-green-400">RWF</p>
          </div>
        </div>

        {/* Status badges row */}
        <div className="flex items-center gap-2 flex-wrap">
          <StatusBadge status={order.orderStatus}   config={STATUS_CONFIG} />
          <StatusBadge status={order.paymentStatus} config={PAY_STATUS_CONFIG} />
          {order.paymentMethod && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
              <DollarSign className="w-3 h-3" />
              {order.paymentMethod}
            </span>
          )}
        </div>

        {/* Order info */}
        <div>
          <SectionLabel>Order Info</SectionLabel>
          <div className="bg-gray-50 rounded-xl p-3">
            <InfoRow label="Order Number" value={order.orderNumber} />
            <InfoRow label="Order Date"   value={new Date(order.orderDate).toLocaleString()} />
            {order.paidAt && (
              <InfoRow label="Paid At" value={new Date(order.paidAt).toLocaleString()} />
            )}
          </div>
        </div>

        {/* Payment reference */}
        {order.paypackRef && (
          <div>
            <SectionLabel>Payment Reference</SectionLabel>
            <div className="flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-xl p-3">
              <Phone className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs font-mono text-blue-700 break-all">{order.paypackRef}</p>
            </div>
          </div>
        )}

        {/* Delivery */}
        {order.deliveryAddress && (
          <div>
            <SectionLabel>Delivery</SectionLabel>
            <div className="flex items-start gap-2 bg-gray-50 rounded-xl p-3">
              <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-gray-700">{order.deliveryAddress}</p>
            </div>
          </div>
        )}

        {/* Notes */}
        {order.notes && (
          <div>
            <SectionLabel>Notes</SectionLabel>
            <p className="text-xs text-gray-600 bg-yellow-50 border border-yellow-100 rounded-xl p-3 whitespace-pre-wrap">
              {order.notes}
            </p>
          </div>
        )}

      </ModalBody>
      <ModalFooter>
        <BtnPrimary onClick={onClose} colorClass="bg-indigo-600 hover:bg-indigo-700">
          Close
        </BtnPrimary>
      </ModalFooter>
    </Modal>
  );
};

/* ═══════════════════════════════════════════
   CANCEL MODAL
═══════════════════════════════════════════ */
const CancelModal = ({ order, onClose, onConfirm, processing }) => {
  const [reason, setReason] = useState('');
  const [err,    setErr]    = useState('');

  const handleConfirm = () => {
    if (reason.length > MAX_CANCEL_REASON) {
      setErr(`Max ${MAX_CANCEL_REASON} characters`);
      return;
    }
    onConfirm(reason);
  };

  return (
    <Modal onClose={onClose}>
      <ModalHeader
        title="Cancel Order"
        subtitle={order.orderNumber}
        onClose={onClose}
        accentClass="from-red-600 to-red-500"
      />
      <ModalBody>

        {/* Warning icon + message */}
        <div className="text-center py-2">
          <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <XCircle className="w-7 h-7 text-red-600" />
          </div>
          <p className="text-sm text-gray-700">
            Are you sure you want to cancel{' '}
            <span className="font-bold text-gray-900">{order.orderNumber}</span>?
          </p>
          <p className="text-xs text-gray-400 mt-1">This action cannot be undone.</p>
        </div>

        {/* Order summary */}
        <div className="bg-gray-50 rounded-xl p-3">
          <InfoRow label="Amount"   value={`${parseFloat(order.totalAmount).toLocaleString()} RWF`} />
          <InfoRow label="Quantity" value={`${order.quantity} sheets`} />
          <InfoRow label="Status"   value={
            <StatusBadge status={order.orderStatus} config={STATUS_CONFIG} />
          } />
        </div>

        {/* Cancel reason */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Reason <span className="normal-case text-gray-400 font-normal">(optional)</span>
            </label>
            <CharCount current={reason.length} max={MAX_CANCEL_REASON} />
          </div>
          <textarea
            value={reason}
            onChange={e => {
              const v = e.target.value.slice(0, MAX_CANCEL_REASON);
              setReason(v);
              setErr('');
            }}
            className={`w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white resize-none ${
              err ? 'border-red-300 focus:ring-red-300' : 'border-gray-200 focus:ring-red-400'
            }`}
            rows="3"
            placeholder="Why are you cancelling this order?"
            maxLength={MAX_CANCEL_REASON}
            disabled={processing}
          />
          <FieldError msg={err} />
        </div>

      </ModalBody>
      <ModalFooter>
        <BtnSecondary onClick={onClose} disabled={processing}>Keep Order</BtnSecondary>
        <BtnPrimary
          onClick={handleConfirm}
          loading={processing}
          colorClass="bg-red-600 hover:bg-red-700"
        >
          <XCircle className="w-4 h-4" /> Cancel Order
        </BtnPrimary>
      </ModalFooter>
    </Modal>
  );
};

/* ═══════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════ */
const MyOrders = () => {
  const { token } = useAuth();
  const { refreshNotifications, markOrdersAsSeen } = useNotifications();

  const [orders,         setOrders]         = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [error,          setError]          = useState('');
  const [success,        setSuccess]        = useState('');
  const [processing,     setProcessing]     = useState(false);

  const [searchTerm,   setSearchTerm]   = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [selectedOrder,    setSelectedOrder]    = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showCancelModal,  setShowCancelModal]  = useState(false);

  const [notificationDismissed, setNotificationDismissed] = useState(false);

  useEffect(() => { fetchOrders(); }, []);

  useEffect(() => {
    let result = [...orders];
    if (searchTerm)
      result = result.filter(o => o.orderNumber?.toLowerCase().includes(searchTerm.toLowerCase()));
    if (statusFilter !== 'ALL')
      result = result.filter(o => o.orderStatus === statusFilter);
    setFilteredOrders(result);
  }, [searchTerm, statusFilter, orders]);

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await clientOrderApiService.getMyOrders(token);
      setOrders(data);
      setFilteredOrders(data);
      refreshNotifications();
    } catch (err) {
      setError('Failed to load orders: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (reason) => {
    setProcessing(true);
    setError('');
    try {
      await clientOrderApiService.cancelOrder(token, selectedOrder.id, reason);
      setSuccess('Order cancelled successfully!');
      setShowCancelModal(false);
      setSelectedOrder(null);
      fetchOrders();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleDismissNotification = async () => {
    const ids = orders
      .filter(o => o.orderStatus === 'PREPARING' || o.orderStatus === 'READY_FOR_PICKUP')
      .map(o => o.id);
    if (ids.length) await markOrdersAsSeen(ids);
    setNotificationDismissed(true);
  };

  const preparingCount = orders.filter(o => o.orderStatus === 'PREPARING').length;
  const readyCount     = orders.filter(o => o.orderStatus === 'READY_FOR_PICKUP').length;
  const hasNotifications = (preparingCount > 0 || readyCount > 0) && !notificationDismissed;

  const canCancel = (order) =>
    order.orderStatus === 'PAID' || order.orderStatus === 'PENDING_PAYMENT';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Loader className="w-10 h-10 text-indigo-500 animate-spin mx-auto" />
          <p className="mt-3 text-sm text-gray-400">Loading your orders…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* ── Page header ── */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">My Orders</h1>
        <p className="text-sm text-gray-500 mt-0.5">View and track your order history</p>
      </div>

      {/* ── Notification banner ── */}
      {hasNotifications && (
        <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4 flex items-start gap-3">
          <div className="w-9 h-9 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
            <Bell className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-blue-900">Order Updates</p>
            <div className="mt-1 space-y-0.5 text-xs text-blue-700">
              {preparingCount > 0 && (
                <p className="flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" />
                  <strong>{preparingCount}</strong> order{preparingCount !== 1 ? 's' : ''} being prepared
                </p>
              )}
              {readyCount > 0 && (
                <p className="flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5" />
                  <strong>{readyCount}</strong> order{readyCount !== 1 ? 's' : ''} ready for pickup
                </p>
              )}
            </div>
          </div>
          <button onClick={handleDismissNotification}
            className="p-1 hover:bg-blue-100 rounded-lg transition-colors flex-shrink-0">
            <X className="w-4 h-4 text-blue-600" />
          </button>
        </div>
      )}

      {/* ── Alerts ── */}
      {success && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded-xl flex items-start gap-2 text-sm">
          <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-green-600" />
          <span className="flex-1">{success}</span>
          <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-2 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* ── Filters ── */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by order number…"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:border-transparent outline-none bg-gray-50 focus:bg-white transition-all"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:border-transparent outline-none appearance-none bg-gray-50"
            >
              <option value="ALL">All Status</option>
              <option value="PENDING_PAYMENT">Pending Payment</option>
              <option value="PAID">Paid</option>
              <option value="PREPARING">Preparing</option>
              <option value="READY_FOR_PICKUP">Ready for Pickup</option>
              <option value="DELIVERED">Delivered</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-2">
          Showing <strong className="text-gray-600">{filteredOrders.length}</strong> of {orders.length} orders
        </p>
      </div>

      {/* ── Desktop table ── */}
      <div className="hidden md:block bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {['Order', 'Qty', 'Amount', 'Status', 'Payment', 'Date', ''].map(h => (
                  <th key={h} className={`px-5 py-3 text-xs font-bold text-gray-400 uppercase tracking-wider ${h ? 'text-left' : 'text-right'}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-5 py-10 text-center text-sm text-gray-400">
                    No orders found
                  </td>
                </tr>
              ) : filteredOrders.map(order => (
                <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3">
                    <p className="text-sm font-semibold text-gray-800">{order.orderNumber}</p>
                    {order.paypackRef && (
                      <p className="text-xs text-gray-400 font-mono mt-0.5">
                        {order.paypackRef.substring(0, 12)}…
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-3 text-sm text-gray-700">{order.quantity} <span className="text-gray-400 text-xs">sheets</span></td>
                  <td className="px-5 py-3 text-sm font-semibold text-gray-800">
                    {parseFloat(order.totalAmount).toLocaleString()} <span className="text-xs font-normal text-gray-400">RWF</span>
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={order.orderStatus} config={STATUS_CONFIG} />
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={order.paymentStatus} config={PAY_STATUS_CONFIG} />
                  </td>
                  <td className="px-5 py-3 text-xs text-gray-500">
                    {new Date(order.orderDate).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => { setSelectedOrder(order); setShowDetailsModal(true); }}
                        className="p-1.5 text-indigo-500 hover:bg-indigo-50 rounded-lg transition-colors"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {canCancel(order) && (
                        <button
                          onClick={() => { setSelectedOrder(order); setShowCancelModal(true); }}
                          className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition-colors"
                          title="Cancel Order"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Mobile cards ── */}
      <div className="md:hidden space-y-3">
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
            <Package className="w-10 h-10 text-gray-200 mx-auto mb-2" />
            <p className="text-sm text-gray-400">No orders found</p>
          </div>
        ) : filteredOrders.map(order => (
          <div key={order.id} className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="text-sm font-bold text-gray-800">{order.orderNumber}</p>
                <p className="text-xs text-gray-400 mt-0.5">{new Date(order.orderDate).toLocaleDateString()}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <StatusBadge status={order.orderStatus}   config={STATUS_CONFIG} />
                <StatusBadge status={order.paymentStatus} config={PAY_STATUS_CONFIG} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 mb-3">
              <div className="bg-gray-50 rounded-lg p-2 text-center">
                <p className="text-xs text-gray-400">Qty</p>
                <p className="text-sm font-bold text-gray-800">{order.quantity} <span className="font-normal text-xs">sheets</span></p>
              </div>
              <div className="bg-green-50 rounded-lg p-2 text-center">
                <p className="text-xs text-gray-400">Amount</p>
                <p className="text-sm font-bold text-green-700">{parseFloat(order.totalAmount).toLocaleString()} <span className="font-normal text-xs">RWF</span></p>
              </div>
            </div>
            <div className="flex gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => { setSelectedOrder(order); setShowDetailsModal(true); }}
                className="flex-1 py-2 text-xs font-semibold text-indigo-600 border border-indigo-200 rounded-lg hover:bg-indigo-50 transition-colors"
              >
                View Details
              </button>
              {canCancel(order) && (
                <button
                  onClick={() => { setSelectedOrder(order); setShowCancelModal(true); }}
                  className="px-4 py-2 text-xs font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ══════════════════════════════════
          DETAILS MODAL
      ══════════════════════════════════ */}
      {showDetailsModal && selectedOrder && (
        <DetailsModal
          order={selectedOrder}
          onClose={() => setShowDetailsModal(false)}
        />
      )}

      {/* ══════════════════════════════════
          CANCEL MODAL
      ══════════════════════════════════ */}
      {showCancelModal && selectedOrder && (
        <CancelModal
          order={selectedOrder}
          onClose={() => { setShowCancelModal(false); setSelectedOrder(null); }}
          onConfirm={handleCancelOrder}
          processing={processing}
        />
      )}

    </div>
  );
};

export default MyOrders;