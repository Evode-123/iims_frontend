import React, { useState, useEffect } from 'react';
import { 
  Search, Eye, X, Loader, ShoppingBag, Download
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import html2pdf from 'html2pdf.js';

/* ═══════════════════════════════════════════
   SHARED UI HELPERS  (same style as other modals)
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

const ModalHeader = ({ title, subtitle, onClose }) => (
  <div className="bg-gradient-to-r from-green-600 to-emerald-500 rounded-t-2xl px-5 py-4 flex items-start justify-between flex-shrink-0">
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
   VIEW MODAL  (compact, matches AllOrders)
═══════════════════════════════════════════ */
const ViewModal = ({ sale, onClose, onDownload, downloading }) => (
  <Modal onClose={onClose}>
    <ModalHeader
      title={sale.saleNumber}
      subtitle={`Customer: ${sale.customerName || 'Walk-in Customer'}`}
      onClose={onClose}
    />
    <ModalBody>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
          <p className="text-xs text-green-600 font-medium mb-1">Total Items</p>
          <p className="text-2xl font-bold text-green-700">{sale.totalQuantity}</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
          <p className="text-xs text-emerald-600 font-medium mb-1">Total Amount</p>
          <p className="text-lg font-bold text-emerald-700">
            {sale.totalAmount?.toLocaleString()} <span className="text-xs">RWF</span>
          </p>
        </div>
      </div>

      {/* Sale info */}
      <div>
        <SectionLabel>Sale Info</SectionLabel>
        <div className="bg-gray-50 rounded-xl p-3">
          <InfoRow
            label="Status"
            value={
              <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                Completed
              </span>
            }
          />
          <InfoRow label="Sale Date"   value={new Date(sale.saleDate).toLocaleDateString()} />
          <InfoRow label="Created By"  value={sale.createdBy} />
          {sale.createdAt && (
            <InfoRow label="Created At" value={new Date(sale.createdAt).toLocaleString()} />
          )}
        </div>
      </div>

      {/* Sale items */}
      {sale.items?.length > 0 && (
        <div>
          <SectionLabel>Sale Items ({sale.items.length})</SectionLabel>
          <div className="space-y-1.5">
            {sale.items.map((item, i) => (
              <div key={i} className="bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-gray-700">{item.productionNumber}</span>
                  <span className="text-xs text-gray-400">{item.lengthPerSheet}m/sheet</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">
                    {item.quantitySold} sheets × {item.pricePerUnit?.toLocaleString()} RWF
                  </span>
                  <span className="text-xs font-bold text-green-600">
                    {item.lineTotal?.toLocaleString()} RWF
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payment info */}
      <div>
        <SectionLabel>Payment Information</SectionLabel>
        <div className="bg-gray-50 rounded-xl p-3">
          {sale.paymentType && <InfoRow label="Payment Type" value={sale.paymentType} />}
          {sale.initialPaymentMethod && <InfoRow label="Method" value={sale.initialPaymentMethod} />}
          {sale.initialAmountPaid > 0 && (
            <InfoRow label="Amount Paid" value={`${sale.initialAmountPaid?.toLocaleString()} RWF`} />
          )}
          {sale.paymentDate && (
            <InfoRow label="Payment Date" value={new Date(sale.paymentDate).toLocaleDateString()} />
          )}
        </div>
      </div>

    </ModalBody>
    <ModalFooter>
      <BtnSecondary onClick={onClose}>Close</BtnSecondary>
      <BtnPrimary onClick={() => onDownload(sale)} loading={downloading}>
        <Download className="w-4 h-4" /> Download PDF
      </BtnPrimary>
    </ModalFooter>
  </Modal>
);

/* ═══════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════ */
const AllSales = () => {
  const { token } = useAuth();
  const [sales,         setSales]         = useState([]);
  const [filteredSales, setFilteredSales] = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState('');
  const [downloading,   setDownloading]   = useState(false);

  const [searchTerm,       setSearchTerm]       = useState('');
  const [selectedSale,     setSelectedSale]     = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  useEffect(() => { fetchSales(); }, []);
  useEffect(() => { applyFilters(); }, [searchTerm, sales]);

  const fetchSales = async () => {
    setLoading(true);
    try {
      const data = await orderApiService.getAllSales(token);
      setSales(data);
    } catch (err) {
      setError('Failed to fetch sales: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let result = [...sales];
    if (searchTerm) {
      result = result.filter(s =>
        s.saleNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.customerName?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    setFilteredSales(result);
  };

  const downloadSalePDF = async (sale) => {
    setDownloading(true);
    try {
      const content = `
        <div style="font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto;">
          <div style="border-bottom: 3px solid #059669; padding-bottom: 20px; margin-bottom: 30px;">
            <h1 style="color: #1f2937; margin: 0; font-size: 28px;">SALE RECEIPT</h1>
            <p style="color: #6b7280; margin: 5px 0 0 0;">TD Metal Sheet Industries</p>
          </div>
          <div style="background: linear-gradient(to right, #d1fae5, #a7f3d0); padding: 20px; border-radius: 8px; margin-bottom: 25px;">
            <h2 style="margin: 0; font-size: 22px; color: #065f46;">${sale.saleNumber}</h2>
            <p style="margin: 8px 0 0 0; color: #374151; font-size: 14px;">👤 ${sale.customerName || 'Walk-in Customer'} &nbsp;|&nbsp; 📅 ${new Date(sale.saleDate).toLocaleDateString()}</p>
          </div>
          ${sale.items?.length ? `
          <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin-bottom: 25px;">
            <h3 style="margin: 0 0 15px 0; font-size: 16px; font-weight: 600;">Sale Items</h3>
            ${sale.items.map(item => `
              <div style="background: white; padding: 12px; border-radius: 6px; margin-bottom: 8px;">
                <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
                  <span style="font-weight:600;font-size:14px;">${item.productionNumber}</span>
                  <span style="color:#6b7280;font-size:12px;">${item.lengthPerSheet}m per sheet</span>
                </div>
                <div style="display:flex;justify-content:space-between;">
                  <span style="color:#6b7280;font-size:13px;">${item.quantitySold} sheets × ${item.pricePerUnit?.toLocaleString()} RWF</span>
                  <span style="font-weight:600;font-size:13px;">${item.lineTotal?.toLocaleString()} RWF</span>
                </div>
              </div>
            `).join('')}
          </div>` : ''}
          ${sale.paymentType || sale.initialPaymentMethod ? `
          <div style="background: #dbeafe; padding: 20px; border-radius: 8px; margin-bottom: 25px;">
            <h3 style="margin: 0 0 12px 0; color: #1e40af; font-size: 16px;">Payment Information</h3>
            <p style="font-size:13px;color:#1e40af;">${sale.paymentType ? `Type: <b>${sale.paymentType}</b>` : ''}${sale.initialPaymentMethod ? ` &nbsp;|&nbsp; Method: <b>${sale.initialPaymentMethod}</b>` : ''}${sale.initialAmountPaid > 0 ? ` &nbsp;|&nbsp; Paid: <b>${sale.initialAmountPaid?.toLocaleString()} RWF</b>` : ''}</p>
          </div>` : ''}
          <div style="background:linear-gradient(to right,#d1fae5,#a7f3d0);padding:20px;border-radius:8px;border:2px solid #059669;margin-bottom:25px;display:flex;gap:40px;">
            <div><p style="margin:0;font-size:12px;color:#047857;">Total Items</p><p style="margin:8px 0 0;font-size:28px;font-weight:bold;color:#065f46;">${sale.totalQuantity}</p></div>
            <div><p style="margin:0;font-size:12px;color:#047857;">Total Amount</p><p style="margin:8px 0 0;font-size:28px;font-weight:bold;color:#059669;">${sale.totalAmount?.toLocaleString()} RWF</p></div>
          </div>
          <div style="border-top:1px solid #e5e7eb;padding-top:15px;margin-top:15px;">
            <p style="margin:0;color:#9ca3af;font-size:10px;">${sale.createdBy ? `Created by: ${sale.createdBy}<br>` : ''}${sale.createdAt ? `Created: ${new Date(sale.createdAt).toLocaleString()}` : ''}</p>
          </div>
          <div style="text-align:center;margin-top:30px;padding-top:15px;border-top:1px solid #e5e7eb;">
            <p style="margin:0;color:#6b7280;font-size:12px;">TD Metal Sheet Industries</p>
            <p style="margin:4px 0 0;color:#9ca3af;font-size:10px;">Thank you for your purchase!</p>
          </div>
        </div>`;

      const el = document.createElement('div');
      el.innerHTML = content;
      await html2pdf().set({
        margin: [10, 10, 10, 10],
        filename: `Sale_${sale.saleNumber}_Receipt.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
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

      {/* ── Search (unchanged) ── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by sale number or customer..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
          />
        </div>
        <div className="mt-3 text-sm text-gray-600">
          Showing {filteredSales.length} of {sales.length} sales
        </div>
      </div>

      {/* ── Sales Table — Desktop (unchanged) ── */}
      <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Customer</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Items</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Payment</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Amount</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-gray-500">No sales found</td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <div className="font-medium text-gray-800">{sale.customerName || 'Walk-in'}</div>
                        <div className="text-gray-500">{sale.customerPhone || 'N/A'}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-800">{sale.totalQuantity} sheets</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        {sale.initialPaymentMethod && (
                          <div className="font-medium text-gray-800">{sale.initialPaymentMethod}</div>
                        )}
                        {sale.paymentType && (
                          <div className="text-xs text-gray-500">{sale.paymentType}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-semibold text-green-600">
                        {sale.totalAmount.toLocaleString()} RWF
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(sale.saleDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => { setSelectedSale(sale); setShowDetailsModal(true); }}
                          className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => downloadSalePDF(sale)}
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

      {/* ── Sales Cards — Mobile (unchanged) ── */}
      <div className="md:hidden space-y-4">
        {filteredSales.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No sales found</p>
          </div>
        ) : (
          filteredSales.map((sale) => (
            <div key={sale.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-800">{sale.saleNumber}</h3>
                  <p className="text-sm text-gray-600">{sale.customerName || 'Walk-in Customer'}</p>
                </div>
                <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                  Completed
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                <div>
                  <p className="text-gray-600">Amount</p>
                  <p className="font-semibold text-green-600">{sale.totalAmount.toLocaleString()} RWF</p>
                </div>
                <div>
                  <p className="text-gray-600">Items</p>
                  <p className="font-semibold text-gray-800">{sale.totalQuantity} sheets</p>
                </div>
                {sale.initialPaymentMethod && (
                  <div className="col-span-2">
                    <p className="text-gray-600">Payment</p>
                    <p className="font-semibold text-gray-800">{sale.initialPaymentMethod}</p>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { setSelectedSale(sale); setShowDetailsModal(true); }}
                  className="flex-1 py-2 text-primary-600 border border-primary-600 rounded-lg hover:bg-primary-50 transition-colors text-sm flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" /> View Details
                </button>
                <button
                  onClick={() => downloadSalePDF(sale)}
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
      {showDetailsModal && selectedSale && (
        <ViewModal
          sale={selectedSale}
          onClose={() => setShowDetailsModal(false)}
          onDownload={downloadSalePDF}
          downloading={downloading}
        />
      )}
    </div>
  );
};

export default AllSales;