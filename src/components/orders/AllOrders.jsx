import React, { useState, useEffect } from 'react';
import { 
  Search, Filter, Eye, X, Loader, Package, Calendar, User, Download
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import html2pdf from 'html2pdf.js';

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

const ModalHeader = ({ title, subtitle, onClose, accentClass = 'from-blue-600 to-blue-500' }) => (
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

const BtnPrimary = ({ children, onClick, disabled, loading, colorClass = 'bg-green-600 hover:bg-green-700' }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled || loading}
    className={`flex-1 px-4 py-2.5 ${colorClass} text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
  >
    {loading ? <Loader className="w-4 h-4 animate-spin" /> : children}
  </button>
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
   STATUS HELPERS
═══════════════════════════════════════════ */
const getStatusColor = (status) => {
  const colors = {
    PENDING:       'bg-yellow-100 text-yellow-800',
    PAID:          'bg-blue-100 text-blue-800',
    IN_PRODUCTION: 'bg-purple-100 text-purple-800',
    FINISHED:      'bg-green-100 text-green-800',
    DELIVERED:     'bg-emerald-100 text-emerald-800',
    CANCELLED:     'bg-red-100 text-red-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
};

const getStatusBgColor = (status) => {
  const colors = {
    PENDING:       '#fef3c7',
    PAID:          '#dbeafe',
    IN_PRODUCTION: '#e9d5ff',
    FINISHED:      '#d1fae5',
    DELIVERED:     '#a7f3d0',
    CANCELLED:     '#fee2e2',
  };
  return colors[status] || '#f3f4f6';
};

const getStatusAccent = (status) => {
  const accents = {
    PENDING:       'from-amber-500 to-orange-400',
    PAID:          'from-blue-600 to-blue-500',
    IN_PRODUCTION: 'from-purple-600 to-purple-500',
    FINISHED:      'from-green-600 to-emerald-500',
    DELIVERED:     'from-emerald-600 to-teal-500',
    CANCELLED:     'from-red-500 to-red-400',
  };
  return accents[status] || 'from-gray-500 to-gray-400';
};

/* ═══════════════════════════════════════════
   VIEW MODAL  (compact, matches other pages)
═══════════════════════════════════════════ */
const ViewModal = ({ order, onClose, onDownload, downloading }) => (
  <Modal onClose={onClose}>
    <ModalHeader
      title={order.orderNumber}
      subtitle={`Customer: ${order.customerName}`}
      onClose={onClose}
      accentClass={getStatusAccent(order.status)}
    />
    <ModalBody>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
          <p className="text-xs text-blue-600 font-medium mb-1">Total Pieces</p>
          <p className="text-2xl font-bold text-blue-700">{order.totalPieces}</p>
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
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${getStatusColor(order.status)}`}>
                {order.status}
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
                <span className="text-xs font-bold text-blue-600">{item.totalMeters}m total</span>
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
      <BtnPrimary onClick={() => onDownload(order)} loading={downloading}>
        <Download className="w-4 h-4" /> Download PDF
      </BtnPrimary>
    </ModalFooter>
  </Modal>
);

/* ═══════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════ */
const AllOrders = () => {
  const { token } = useAuth();
  const [orders,          setOrders]          = useState([]);
  const [filteredOrders,  setFilteredOrders]  = useState([]);
  const [loading,         setLoading]         = useState(true);
  const [error,           setError]           = useState('');
  const [downloading,     setDownloading]     = useState(false);

  const [searchTerm,        setSearchTerm]        = useState('');
  const [statusFilter,      setStatusFilter]      = useState('ALL');
  const [selectedOrder,     setSelectedOrder]     = useState(null);
  const [showDetailsModal,  setShowDetailsModal]  = useState(false);

  useEffect(() => { fetchOrders(); }, []);
  useEffect(() => { applyFilters(); }, [searchTerm, statusFilter, orders]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const data = await orderApiService.getAllOrders(token);
      setOrders(data);
    } catch (err) {
      setError('Failed to fetch orders: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let result = [...orders];
    if (searchTerm) {
      result = result.filter(o =>
        o.orderNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.customerName?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (statusFilter !== 'ALL') {
      result = result.filter(o => o.status === statusFilter);
    }
    setFilteredOrders(result);
  };

  const downloadOrderPDF = async (order) => {
    setDownloading(true);
    try {
      const content = `
        <div style="font-family: Arial, sans-serif; padding: 30px; max-width: 800px; margin: 0 auto;">
          <div style="border-bottom: 3px solid #2563eb; padding-bottom: 15px; margin-bottom: 20px;">
            <h1 style="color: #1f2937; margin: 0; font-size: 24px;">ORDER DETAILS</h1>
            <p style="color: #6b7280; margin: 5px 0 0 0; font-size: 12px;">TD Metal Sheet Industries</p>
          </div>
          <div style="background: ${getStatusBgColor(order.status)}; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
            <h2 style="margin: 0; font-size: 18px; color: #1e40af;">${order.orderNumber}</h2>
            <p style="margin: 4px 0 0 0; color: #374151; font-size: 13px;">👤 ${order.customerName} &nbsp;|&nbsp; 📅 ${new Date(order.orderDate).toLocaleDateString()} &nbsp;|&nbsp; Status: <b>${order.status}</b></p>
          </div>
          <div style="background: #f9fafb; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="margin: 0 0 12px 0; font-size: 14px;">Specifications</h3>
            <p style="font-size: 13px; color: #374151;">Color: <b>${order.color}</b> &nbsp;|&nbsp; Type: <b>${order.type}</b> &nbsp;|&nbsp; Width: <b>${order.width}cm</b> &nbsp;|&nbsp; BG: <b>${order.bg}</b></p>
          </div>
          ${order.items?.length ? `
          <div style="background: #f9fafb; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="margin: 0 0 12px 0; font-size: 14px;">Items</h3>
            ${order.items.map(i => `<p style="font-size:13px;margin:4px 0;">${i.lengthPerSheet}m × ${i.quantity} sheets = ${i.totalMeters}m</p>`).join('')}
          </div>` : ''}
          ${order.paymentType ? `
          <div style="background: #d1fae5; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="margin: 0 0 12px 0; font-size: 14px; color: #065f46;">Payment</h3>
            <p style="font-size:13px; color:#065f46;">Type: <b>${order.paymentType}</b>${order.initialPaymentMethod ? ` &nbsp;|&nbsp; Method: <b>${order.initialPaymentMethod}</b>` : ''}${order.initialAmountPaid ? ` &nbsp;|&nbsp; Paid: <b>${order.initialAmountPaid.toLocaleString()} RWF</b>` : ''}</p>
          </div>` : ''}
          <div style="background:#dbeafe;padding:15px;border-radius:8px;margin-bottom:20px;display:flex;gap:40px;">
            <div><p style="margin:0;font-size:12px;color:#1e40af;">Total Pieces</p><p style="margin:6px 0 0;font-size:24px;font-weight:bold;color:#2563eb;">${order.totalPieces}</p></div>
            <div><p style="margin:0;font-size:12px;color:#065f46;">Total Amount</p><p style="margin:6px 0 0;font-size:24px;font-weight:bold;color:#059669;">${order.totalAmount?.toLocaleString()} RWF</p></div>
          </div>
          <div style="border-top:1px solid #e5e7eb;padding-top:12px;margin-top:12px;">
            <p style="margin:0;color:#9ca3af;font-size:10px;">${order.createdBy ? `Created by: ${order.createdBy}<br>` : ''}${order.createdAt ? `Created: ${new Date(order.createdAt).toLocaleString()}` : ''}</p>
          </div>
        </div>`;
      const el = document.createElement('div');
      el.innerHTML = content;
      await html2pdf().set({
        margin: [8,8,8,8],
        filename: `Order_${order.orderNumber}_Details.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
      }).from(el).save();
    } catch (err) {
      console.error('Failed to generate PDF:', err);
    } finally {
      setDownloading(false);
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

      {/* Error */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">{error}</div>
      )}

      {/* ── Filters (unchanged) ── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by order number or customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none appearance-none bg-white"
            >
              <option value="ALL">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="PAID">Paid</option>
              <option value="IN_PRODUCTION">In Production</option>
              <option value="FINISHED">Finished</option>
              <option value="DELIVERED">Delivered</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>
        <div className="mt-3 text-sm text-gray-600">
          Showing {filteredOrders.length} of {orders.length} orders
        </div>
      </div>

      {/* ── Orders Table — Desktop (unchanged) ── */}
      <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Order #</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Customer</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Specifications</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Amount</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-8 text-center text-gray-500">No orders found</td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-800">{order.orderNumber}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <div className="font-medium text-gray-800">{order.customerName}</div>
                        <div className="text-gray-500">{order.customerPhone}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-800">{order.color} - {order.type}</div>
                      <div className="text-xs text-gray-500">{order.width}cm | BG{order.bg}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-semibold text-gray-800">{order.totalAmount.toLocaleString()} RWF</div>
                      <div className="text-xs text-gray-500">{order.totalPieces} pieces</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(order.orderDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => { setSelectedOrder(order); setShowDetailsModal(true); }}
                          className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => downloadOrderPDF(order)}
                          disabled={downloading}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Download PDF"
                        >
                          <Download className="w-4 h-4" />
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

      {/* ── Orders Cards — Mobile (unchanged) ── */}
      <div className="md:hidden space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No orders found</p>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <div key={order.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-800">{order.orderNumber}</h3>
                  <p className="text-sm text-gray-600">{order.customerName}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                  {order.status}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                <div>
                  <p className="text-gray-600">Amount</p>
                  <p className="font-semibold text-gray-800">{order.totalAmount.toLocaleString()} RWF</p>
                </div>
                <div>
                  <p className="text-gray-600">Pieces</p>
                  <p className="font-semibold text-gray-800">{order.totalPieces}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-gray-600">Specs</p>
                  <p className="font-semibold text-gray-800">{order.color} - {order.type}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { setSelectedOrder(order); setShowDetailsModal(true); }}
                  className="flex-1 py-2 text-primary-600 border border-primary-600 rounded-lg hover:bg-primary-50 transition-colors text-sm flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" /> View Details
                </button>
                <button
                  onClick={() => downloadOrderPDF(order)}
                  disabled={downloading}
                  className="px-4 py-2 text-green-600 border border-green-600 rounded-lg hover:bg-green-50 transition-colors text-sm disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ── View Details Modal (compact) ── */}
      {showDetailsModal && selectedOrder && (
        <ViewModal
          order={selectedOrder}
          onClose={() => setShowDetailsModal(false)}
          onDownload={downloadOrderPDF}
          downloading={downloading}
        />
      )}
    </div>
  );
};

export default AllOrders;