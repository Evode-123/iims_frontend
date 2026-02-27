import React, { useState, useEffect } from 'react';
import { 
  CheckCircle, X, Loader, AlertCircle, Eye, Download, CheckCircle2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import html2pdf from 'html2pdf.js';

const ProductionInProgress = ({ onStatusChange }) => {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [processing, setProcessing] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [finishNotes, setFinishNotes] = useState('');

  useEffect(() => {
    fetchInProductionOrders();
  }, []);

  const fetchInProductionOrders = async () => {
    setLoading(true);
    try {
      const data = await orderApiService.getInProductionOrders(token);
      setOrders(data);
    } catch (err) {
      setError('Failed to fetch orders: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFinishProduction = async () => {
    setError('');
    setSuccess('');
    setProcessing(true);

    try {
      await orderApiService.finishProduction(token, selectedOrder.id, {
        notes: finishNotes || 'Production completed'
      });
      setSuccess('Production finished successfully!');
      setShowFinishModal(false);
      setFinishNotes('');
      fetchInProductionOrders();
      if (onStatusChange) onStatusChange();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const downloadProductionOrder = async (order) => {
    setDownloadingPdf(true);
    try {
        const productionDuration = order.productionStartedAt 
        ? Math.ceil((new Date() - new Date(order.productionStartedAt)) / (1000 * 60 * 60 * 24))
        : 0;

        const content = `
        <div style="font-family: Arial, sans-serif; padding: 30px; max-width: 800px; margin: 0 auto;">
            <div style="text-align: center; margin-bottom: 30px; border-bottom: 3px solid #16a34a; padding-bottom: 20px;">
            <h1 style="color: #15803d; margin: 0; font-size: 32px;">PRODUCTION STATUS REPORT</h1>
            <p style="color: #6b7280; margin: 10px 0 0 0; font-size: 14px;">Currently In Manufacturing</p>
            </div>

            <div style="background: #dcfce7; padding: 20px; border-radius: 8px; margin-bottom: 25px; text-align: center; page-break-inside: avoid;">
            <h2 style="color: #15803d; margin: 0 0 10px 0; font-size: 24px;">🔄 IN PRODUCTION</h2>
            <p style="color: #6b7280; margin: 0;">Started ${order.productionStartedAt ? new Date(order.productionStartedAt).toLocaleDateString() : 'N/A'}</p>
            ${productionDuration > 0 ? `<p style="color: #15803d; margin: 10px 0 0 0; font-size: 16px; font-weight: bold;">${productionDuration} day(s) in production</p>` : ''}
            </div>

            <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin-bottom: 25px; border-left: 4px solid #16a34a; page-break-inside: avoid;">
            <table style="width: 100%; border-collapse: collapse;">
                <tr>
                <td style="padding: 6px 0; width: 40%;"><strong style="color: #15803d;">Order Number:</strong></td>
                <td style="padding: 6px 0; font-size: 18px; font-weight: bold;">${order.orderNumber}</td>
                </tr>
                <tr>
                <td style="padding: 6px 0;"><strong style="color: #15803d;">Customer:</strong></td>
                <td style="padding: 6px 0; font-size: 16px;">${order.customerName}</td>
                </tr>
                <tr>
                <td style="padding: 6px 0;"><strong style="color: #15803d;">Order Date:</strong></td>
                <td style="padding: 6px 0;">${new Date(order.orderDate).toLocaleDateString()}</td>
                </tr>
                <tr>
                <td style="padding: 6px 0;"><strong style="color: #15803d;">Started:</strong></td>
                <td style="padding: 6px 0;">${order.productionStartedAt ? new Date(order.productionStartedAt).toLocaleDateString() : 'N/A'}</td>
                </tr>
                ${order.processedBy ? `
                <tr>
                <td style="padding: 6px 0;"><strong style="color: #15803d;">Started By:</strong></td>
                <td style="padding: 6px 0;">${order.processedBy}</td>
                </tr>
                ` : ''}
            </table>
            </div>

            <div style="margin-bottom: 25px; page-break-inside: avoid;">
            <h2 style="color: #15803d; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px; margin-bottom: 20px;">Product Specifications</h2>
            <div style="background: #f9fafb; padding: 20px; border-radius: 8px;">
                <table style="width: 100%; border-collapse: collapse;">
                <tr>
                    <td style="padding: 10px; width: 50%;">
                    <strong style="color: #6b7280; font-size: 12px; display: block; margin-bottom: 4px;">Color</strong>
                    <span style="font-size: 16px; font-weight: bold; color: #111827;">${order.color}</span>
                    </td>
                    <td style="padding: 10px; width: 50%;">
                    <strong style="color: #6b7280; font-size: 12px; display: block; margin-bottom: 4px;">Type</strong>
                    <span style="font-size: 16px; font-weight: bold; color: #111827;">${order.type}</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 10px;">
                    <strong style="color: #6b7280; font-size: 12px; display: block; margin-bottom: 4px;">Shape</strong>
                    <span style="font-size: 16px; font-weight: bold; color: #111827;">${order.shape || 'N/A'}</span>
                    </td>
                    <td style="padding: 10px;">
                    <strong style="color: #6b7280; font-size: 12px; display: block; margin-bottom: 4px;">Width</strong>
                    <span style="font-size: 16px; font-weight: bold; color: #111827;">${order.width} cm</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 10px;">
                    <strong style="color: #6b7280; font-size: 12px; display: block; margin-bottom: 4px;">BG (Gauge)</strong>
                    <span style="font-size: 16px; font-weight: bold; color: #111827;">${order.bg}</span>
                    </td>
                </tr>
                </table>
            </div>
            </div>

            ${order.items && order.items.length > 0 ? `
            <div style="margin-bottom: 25px; page-break-before: auto;">
            <h2 style="color: #15803d; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px; margin-bottom: 20px;">Order Items</h2>
            <table style="width: 100%; border-collapse: collapse; border: 1px solid #e5e7eb;">
                <thead>
                <tr style="background: #f3f4f6;">
                    <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e5e7eb;">Length/Sheet</th>
                    <th style="padding: 12px; text-align: center; border-bottom: 2px solid #e5e7eb;">Quantity</th>
                    <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e5e7eb;">Total Meters</th>
                </tr>
                </thead>
                <tbody>
                ${order.items.map(item => `
                    <tr style="border-bottom: 1px solid #e5e7eb;">
                    <td style="padding: 12px; font-weight: 600;">${item.lengthPerSheet}m</td>
                    <td style="padding: 12px; text-align: center;">${item.quantity} sheets</td>
                    <td style="padding: 12px; text-align: right; font-weight: bold; color: #16a34a;">${item.totalMeters}m</td>
                    </tr>
                `).join('')}
                </tbody>
            </table>
            </div>
            ` : ''}

            <div style="background: #dcfce7; padding: 20px; border-radius: 8px; margin-bottom: 25px; page-break-inside: avoid;">
            <table style="width: 100%; border-collapse: collapse;">
                <tr>
                <td style="padding: 12px; width: 50%;">
                    <strong style="color: #15803d; font-size: 14px; display: block; margin-bottom: 4px;">Total Pieces</strong>
                    <span style="font-size: 32px; font-weight: bold; color: #15803d;">${order.totalPieces}</span>
                </td>
                <td style="padding: 12px; width: 50%; text-align: right;">
                    <strong style="color: #15803d; font-size: 14px; display: block; margin-bottom: 4px;">Order Value</strong>
                    <span style="font-size: 32px; font-weight: bold; color: #15803d;">${order.totalAmount.toLocaleString()} RWF</span>
                </td>
                </tr>
            </table>
            </div>

            <div style="margin-top: 40px; page-break-inside: avoid;">
            <table style="width: 100%; border-collapse: collapse;">
                <tr>
                <td style="width: 33%; padding-right: 15px;">
                    <div style="border-top: 2px solid #000; padding-top: 10px; margin-top: 40px;">
                    <strong>Production Lead</strong><br>
                    <span style="color: #6b7280; font-size: 12px;">Name & Signature</span>
                    </div>
                </td>
                <td style="width: 33%; padding: 0 15px;">
                    <div style="border-top: 2px solid #000; padding-top: 10px; margin-top: 40px;">
                    <strong>Quality Control</strong><br>
                    <span style="color: #6b7280; font-size: 12px;">Name & Signature</span>
                    </div>
                </td>
                <td style="width: 33%; padding-left: 15px;">
                    <div style="border-top: 2px solid #000; padding-top: 10px; margin-top: 40px;">
                    <strong>Supervisor</strong><br>
                    <span style="color: #6b7280; font-size: 12px;">Name & Signature</span>
                    </div>
                </td>
                </tr>
            </table>
            </div>

            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 12px;">
            <p>Generated on ${new Date().toLocaleString()}</p>
            </div>
        </div>
        `;

        const opt = {
        margin: 10,
        filename: `Production_Status_${order.orderNumber}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
        };

        await html2pdf().set(opt).from(content).save();
        setSuccess('PDF downloaded successfully!');
        setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
        setError('Failed to generate PDF: ' + err.message);
    } finally {
        setDownloadingPdf(false);
    }
    };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader className="w-12 h-12 text-green-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Messages */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
          <span className="text-green-800 font-medium">{success}</span>
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <span className="text-red-800 font-medium">{error}</span>
        </div>
      )}

      {/* Orders List - Vertical Stack */}
      {orders.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-16 text-center">
          <CheckCircle2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">No orders in production</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300">
              <div className="flex flex-col lg:flex-row">
                {/* Left Section - Order Info */}
                <div className="flex-1 p-4 border-b lg:border-b-0 lg:border-r border-gray-100">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-gray-900 truncate">{order.orderNumber}</h3>
                      <p className="text-sm text-gray-600 truncate">{order.customerName}</p>
                    </div>
                    <span className="px-2.5 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full uppercase ml-2 flex-shrink-0 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Active
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 space-y-0.5">
                    <p>Order: {new Date(order.orderDate).toLocaleDateString()}</p>
                    {order.productionStartedAt && (
                      <p className="text-green-600 font-medium">
                        Started: {new Date(order.productionStartedAt).toLocaleDateString()}
                        {' '}({Math.ceil((new Date() - new Date(order.productionStartedAt)) / (1000 * 60 * 60 * 24))}d)
                      </p>
                    )}
                  </div>
                </div>

                {/* Middle Section - Specifications */}
                <div className="flex-1 p-4 border-b lg:border-b-0 lg:border-r border-gray-100">
                  <h4 className="text-xs font-semibold text-gray-700 mb-3 uppercase tracking-wide">Specifications</h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Color</p>
                      <p className="font-semibold text-gray-900 truncate">{order.color}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Type</p>
                      <p className="font-semibold text-gray-900 truncate">{order.type}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Shape</p>
                      <p className="font-semibold text-gray-900 truncate">{order.shape || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Width</p>
                      <p className="font-semibold text-gray-900">{order.width} cm</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-xs text-gray-500 mb-0.5">BG</p>
                      <p className="font-semibold text-gray-900">{order.bg}</p>
                    </div>
                  </div>
                </div>

                {/* Right Section - Totals & Actions */}
                <div className="p-4 lg:w-64">
                  <div className="flex justify-between items-end mb-4">
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Pieces</p>
                      <p className="text-xl font-bold text-gray-900">{order.totalPieces}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500 mb-0.5">Amount</p>
                      <p className="text-xl font-bold text-green-600">{order.totalAmount.toLocaleString()} <span className="text-sm">RWF</span></p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => { setSelectedOrder(order); setShowDetailsModal(true); }}
                      className="flex-1 px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 hover:border-gray-400 transition-all text-sm font-medium flex items-center justify-center gap-1.5"
                    >
                      <Eye className="w-4 h-4" />
                      View
                    </button>
                    <button
                      onClick={() => { setSelectedOrder(order); setShowFinishModal(true); }}
                      className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all text-sm font-medium flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Finish
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Finish Modal */}
      {showFinishModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">Finish Production</h3>
              <button onClick={() => setShowFinishModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-sm text-gray-700 mb-1"><strong>Order:</strong> {selectedOrder.orderNumber}</p>
                <p className="text-sm text-gray-700 mb-1"><strong>Customer:</strong> {selectedOrder.customerName}</p>
                <p className="text-sm text-gray-700"><strong>Pieces:</strong> {selectedOrder.totalPieces}</p>
                {selectedOrder.productionStartedAt && (
                  <p className="text-sm text-green-600 mt-2">
                    <strong>Duration:</strong> {Math.ceil((new Date() - new Date(selectedOrder.productionStartedAt)) / (1000 * 60 * 60 * 24))} day(s)
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Completion Notes (Optional)
                </label>
                <textarea
                  value={finishNotes}
                  onChange={(e) => setFinishNotes(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                  rows="4"
                  placeholder="Add any notes..."
                  disabled={processing}
                />
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t border-gray-200">
              <button
                onClick={() => setShowFinishModal(false)}
                disabled={processing}
                className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleFinishProduction}
                disabled={processing}
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all font-semibold flex items-center justify-center gap-2"
              >
                {processing ? <Loader className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                Finish Production
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full my-8">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">Production Details</h3>
              <button onClick={() => setShowDetailsModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[calc(100vh-250px)] overflow-y-auto">
              <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-2xl font-bold text-gray-900 mb-2">{selectedOrder.orderNumber}</h4>
                    <p className="text-gray-700">{selectedOrder.customerName}</p>
                    <p className="text-sm text-gray-600 mt-2">Order: {new Date(selectedOrder.orderDate).toLocaleDateString()}</p>
                    {selectedOrder.productionStartedAt && (
                      <>
                        <p className="text-sm text-green-600">Started: {new Date(selectedOrder.productionStartedAt).toLocaleDateString()}</p>
                        <p className="text-sm text-green-600 font-semibold">
                          Duration: {Math.ceil((new Date() - new Date(selectedOrder.productionStartedAt)) / (1000 * 60 * 60 * 24))} day(s)
                        </p>
                      </>
                    )}
                  </div>
                  <span className="px-4 py-2 bg-green-600 text-white text-sm font-bold rounded-full">ACTIVE</span>
                </div>
              </div>

              <div>
                <h5 className="font-bold text-gray-900 mb-4">Product Specifications</h5>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'Color', value: selectedOrder.color },
                    { label: 'Type', value: selectedOrder.type },
                    { label: 'Shape', value: selectedOrder.shape || 'N/A' },
                    { label: 'Width', value: `${selectedOrder.width} cm` },
                    { label: 'BG (Gauge)', value: selectedOrder.bg },
                  ].map((spec, idx) => (
                    <div key={idx} className="bg-gray-50 rounded-lg p-4">
                      <p className="text-xs text-gray-600 mb-1">{spec.label}</p>
                      <p className="font-semibold text-gray-900">{spec.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              {selectedOrder.items && selectedOrder.items.length > 0 && (
                <div>
                  <h5 className="font-bold text-gray-900 mb-4">Order Items</h5>
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Length/Sheet</th>
                          <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Quantity</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Total Meters</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {selectedOrder.items.map((item, index) => (
                          <tr key={index}>
                            <td className="px-4 py-3 font-medium text-gray-900">{item.lengthPerSheet}m</td>
                            <td className="px-4 py-3 text-center text-gray-700">{item.quantity} sheets</td>
                            <td className="px-4 py-3 text-right font-bold text-green-600">{item.totalMeters}m</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                <div className="grid grid-cols-2 gap-8">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Total Pieces</p>
                    <p className="text-4xl font-bold text-gray-900">{selectedOrder.totalPieces}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600 mb-1">Total Amount</p>
                    <p className="text-4xl font-bold text-green-600">{selectedOrder.totalAmount.toLocaleString()} RWF</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t border-gray-200">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all font-semibold"
              >
                Close
              </button>
              <button
                onClick={() => downloadProductionOrder(selectedOrder)}
                disabled={downloadingPdf}
                className="flex-1 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-all font-semibold flex items-center justify-center gap-2"
              >
                {downloadingPdf ? <Loader className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                Download PDF
              </button>
              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setShowFinishModal(true);
                }}
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all font-semibold flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-5 h-5" />
                Finish Production
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductionInProgress;